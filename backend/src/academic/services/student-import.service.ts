import {
  Injectable,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { SystemRole, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { currentTenantStore } from '../../tenant/tenant-context';

const MAX_ROWS = 500;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const REQUIRED_COLUMNS = [
  'email', 'password', 'firstNameEn', 'lastNameEn',
  'firstNameAr', 'lastNameAr', 'studentCode', 'section',
];

interface CsvRow {
  line: number; // 1-based file line (header = 1)
  fields: Record<string, string>;
}

export interface RowError {
  row: number;
  field?: string;
  message: string;
}

/** Minimal RFC-4180-ish parser: commas, quotes, "" escapes, CRLF. */
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur); cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/**
 * Streams a CSV file as records without holding it all in memory: only
 * the unconsumed tail is kept between chunks. Quote state persists
 * across chunk boundaries so quoted fields may contain newlines.
 */
async function* csvRecords(
  stream: AsyncIterable<Buffer>,
): AsyncGenerator<string> {
  let buffer = '';
  let inQuotes = false;
  let recordStart = 0;
  let bytes = 0;
  for await (const chunk of stream) {
    bytes += chunk.length;
    if (bytes > MAX_FILE_BYTES) {
      throw new BadRequestException('CSV file exceeds the 5MB limit');
    }
    buffer += chunk.toString('utf8');
    let i = 0;
    while (i < buffer.length) {
      const ch = buffer[i];
      if (ch === '"') {
        if (inQuotes && buffer[i + 1] === '"') {
          i += 2;
          continue;
        }
        inQuotes = !inQuotes;
        i++;
        continue;
      }
      if ((ch === '\n' || ch === '\r') && !inQuotes) {
        const isCrlf = ch === '\r' && buffer[i + 1] === '\n';
        yield buffer.slice(recordStart, i);
        i += isCrlf ? 2 : 1;
        recordStart = i;
        continue;
      }
      i++;
    }
    buffer = buffer.slice(recordStart);
    recordStart = 0;
  }
  if (buffer.trim().length > 0) yield buffer;
}

@Injectable()
export class StudentImportService {
  constructor(private readonly prisma: PrismaService) {}

  private requireTenantId(): string {
    const store = currentTenantStore();
    if (!store || store.bypass || !store.tenantId) {
      throw new BadRequestException('Tenant context required');
    }
    return store.tenantId;
  }

  /**
   * Validates every row BEFORE writing anything. With dryRun=true nothing
   * is ever written; otherwise a clean file imports in ONE transaction.
   */
  async importCsv(
    fileStream: AsyncIterable<Buffer>,
    academicYearId: string,
    dryRun: boolean,
  ) {
    const tenantId = this.requireTenantId();

    // ── Stream + parse (capped) ────────────────────────────────────
    const records: CsvRow[] = [];
    let header: string[] | null = null;
    let lineNo = 0;
    for await (const record of csvRecords(fileStream)) {
      lineNo++;
      if (!record.trim()) continue;
      const cells = parseCsvLine(record);
      if (!header) {
        header = cells;
        const missing = REQUIRED_COLUMNS.filter((c) => !header!.includes(c));
        if (missing.length) {
          throw new BadRequestException(
            `CSV is missing required columns: ${missing.join(', ')}`,
          );
        }
        continue;
      }
      if (records.length >= MAX_ROWS) {
        throw new BadRequestException(`CSV exceeds the ${MAX_ROWS} row limit`);
      }
      const fields: Record<string, string> = {};
      header.forEach((col, idx) => { fields[col] = cells[idx] ?? ''; });
      records.push({ line: lineNo, fields });
    }
    if (!header) throw new BadRequestException('Empty CSV file');
    if (records.length === 0) {
      return { dryRun, totalRows: 0, imported: 0, errors: [] };
    }

    // ── Batch lookups ──────────────────────────────────────────────
    const codes = records.map((r) => r.fields.studentCode);
    const emails = records.map((r) => r.fields.email.toLowerCase());
    const [existingCodes, existingEmails, classrooms, studentRole] =
      await Promise.all([
        this.prisma.studentProfile.findMany({
          where: { studentCode: { in: codes } },
          select: { studentCode: true },
        }),
        this.prisma.user.findMany({
          where: { email: { in: emails } },
          select: { email: true },
        }),
        this.prisma.classroom.findMany({
          where: { academicYearId },
          select: {
            id: true, section: true,
            gradeLevel: { select: { nameEn: true } },
          },
        }),
        this.prisma.role.findUnique({
          where: { systemRole: SystemRole.STUDENT },
          select: { id: true },
        }),
      ]);
    if (!studentRole) throw new BadRequestException('STUDENT role not seeded');

    const codeSet = new Set(existingCodes.map((c) => c.studentCode));
    const emailSet = new Set(existingEmails.map((e) => e.email.toLowerCase()));
    const seenCodes = new Set<string>();
    const seenEmails = new Set<string>();

    const errors: RowError[] = [];
    const valid: Array<CsvRow & { classroomId: string; passwordHash: string }> = [];

    for (const row of records) {
      const f = row.fields;
      const rowErrors: RowError[] = [];
      const err = (field: string, message: string) =>
        rowErrors.push({ row: row.line, field, message });

      for (const col of REQUIRED_COLUMNS) {
        if (!f[col]) err(col, `${col} is required`);
      }
      if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) {
        err('email', 'invalid email format');
      }
      if (f.password && f.password.length < 8) {
        err('password', 'password must be at least 8 characters');
      }
      if (f.dateOfBirth && isNaN(Date.parse(f.dateOfBirth))) {
        err('dateOfBirth', 'invalid date (use YYYY-MM-DD)');
      }
      if (f.studentCode) {
        if (codeSet.has(f.studentCode)) err('studentCode', 'studentCode already exists');
        if (seenCodes.has(f.studentCode)) err('studentCode', 'duplicate studentCode in file');
        seenCodes.add(f.studentCode);
      }
      const email = f.email?.toLowerCase();
      if (email) {
        if (emailSet.has(email)) err('email', 'email already registered');
        if (seenEmails.has(email)) err('email', 'duplicate email in file');
        seenEmails.add(email);
      }

      // Resolve section → exactly one classroom in this academic year.
      let classroomId: string | undefined;
      if (f.section) {
        const matches = classrooms.filter((c) => {
          if (c.section !== f.section) return false;
          if (f.gradeLevel && c.gradeLevel.nameEn !== f.gradeLevel) return false;
          return true;
        });
        if (matches.length === 0) {
          err('section', `unknown section "${f.section}" for this academic year`);
        } else if (matches.length > 1) {
          err('section', `section "${f.section}" is ambiguous — add a gradeLevel column`);
        } else {
          classroomId = matches[0].id;
        }
      }

      errors.push(...rowErrors);
      if (rowErrors.length === 0) {
        valid.push({
          ...row,
          classroomId: classroomId!,
          passwordHash: await argon2.hash(f.password),
        });
      }
    }

    const report = {
      dryRun,
      totalRows: records.length,
      validRows: valid.length,
      errors,
    };

    if (errors.length > 0) {
      if (dryRun) return report;
      throw new UnprocessableEntityException({
        message: `${errors.length} row(s) failed validation — nothing was imported`,
        ...report,
      });
    }
    if (dryRun) return report;

    // ── Single transaction: every row commits or none do ───────────
    await this.prisma.$transaction(async (tx) => {
      for (const row of valid) {
        const user = await tx.user.create({
          data: {
            tenantId,
            email: row.fields.email.toLowerCase(),
            passwordHash: row.passwordHash,
            firstNameEn: row.fields.firstNameEn,
            lastNameEn: row.fields.lastNameEn,
            firstNameAr: row.fields.firstNameAr,
            lastNameAr: row.fields.lastNameAr,
            dateOfBirth: row.fields.dateOfBirth
              ? new Date(row.fields.dateOfBirth)
              : undefined,
            status: UserStatus.ACTIVE,
            emailVerifiedAt: new Date(),
          },
        });
        await tx.userRole.create({
          data: { userId: user.id, roleId: studentRole.id, tenantId },
        });
        const profile = await tx.studentProfile.create({
          data: {
            userId: user.id,
            tenantId,
            studentCode: row.fields.studentCode,
          },
        });
        await tx.enrollment.create({
          data: {
            studentProfileId: profile.id,
            classroomId: row.classroomId,
            academicYearId,
          },
        });
      }
    });

    return { dryRun, totalRows: records.length, imported: valid.length, errors: [] };
  }
}
