import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  MarkAttendanceDto,
  MarkSectionAttendanceDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const ATTENDANCE_INCLUDE = {
  student: { select: { id: true, firstNameEn: true, lastNameEn: true, firstNameAr: true, lastNameAr: true } },
  takenBy: { select: { id: true, firstNameEn: true, lastNameEn: true } },
  classroom: { select: { id: true, section: true } },
} as const;

function parseDate(date: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BadRequestException('date must be YYYY-MM-DD');
  }
  return new Date(`${date}T00:00:00.000Z`);
}

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  /** User ids of students with an ACTIVE enrollment in the classroom. */
  private async enrolledUserIds(
    tx: Prisma.TransactionClient | PrismaService,
    classroomId: string,
  ): Promise<Set<string>> {
    const enrollments = await tx.enrollment.findMany({
      where: { classroomId, withdrawnAt: null },
      select: { studentProfile: { select: { userId: true } } },
    });
    return new Set(enrollments.map((e) => e.studentProfile.userId));
  }

  /**
   * Bulk upsert: every record is an upsert on the unique
   * (classroomId, studentId, date, periodNumber) key, inside ONE
   * transaction — a repeat call updates, never duplicates, and any
   * failure rolls the whole batch back.
   */
  private async upsertRecords(
    dto: { classroomId: string; date: string; periodNumber: number },
    records: { studentId: string; status: any; notes?: string }[],
    takenById: string,
  ) {
    const day = parseDate(dto.date);

    return this.prisma.$transaction(async (tx) => {
      const classroom = await tx.classroom.findUnique({
        where: { id: dto.classroomId },
        select: { id: true },
      });
      if (!classroom) throw new NotFoundException('Classroom not found');

      const enrolled = await this.enrolledUserIds(tx, dto.classroomId);
      const invalid = records.filter((r) => !enrolled.has(r.studentId));
      if (invalid.length > 0) {
        throw new BadRequestException(
          `${invalid.length} record(s) reference students not actively enrolled in this section`,
        );
      }

      const results = [];
      for (const r of records) {
        results.push(
          await tx.attendance.upsert({
            where: {
              classroomId_studentId_date_periodNumber: {
                classroomId: dto.classroomId,
                studentId: r.studentId,
                date: day,
                periodNumber: dto.periodNumber,
              },
            },
            create: {
              classroomId: dto.classroomId,
              studentId: r.studentId,
              takenById,
              date: day,
              periodNumber: dto.periodNumber,
              status: r.status,
              notes: r.notes,
            },
            update: { status: r.status, notes: r.notes, takenById },
            include: ATTENDANCE_INCLUDE,
          }),
        );
      }
      return { marked: results.length, records: results };
    });
  }

  async mark(dto: MarkAttendanceDto, takenById: string) {
    return this.upsertRecords(dto, dto.records, takenById);
  }

  /** Marks every actively enrolled student with one status — still one
   *  transaction, so a 30-student section is all-or-nothing. */
  async markSection(dto: MarkSectionAttendanceDto, takenById: string) {
    const records = await this.prisma.$transaction(async (tx) => {
      const classroom = await tx.classroom.findUnique({
        where: { id: dto.classroomId },
        select: { id: true },
      });
      if (!classroom) throw new NotFoundException('Classroom not found');
      const enrollments = await tx.enrollment.findMany({
        where: { classroomId: dto.classroomId, withdrawnAt: null },
        select: { studentProfile: { select: { userId: true } } },
      });
      if (enrollments.length === 0) {
        throw new BadRequestException('No active enrollments in this section');
      }
      return enrollments.map((e) => ({
        studentId: e.studentProfile.userId,
        status: dto.status,
      }));
    });
    return this.upsertRecords(dto, records, takenById);
  }

  async list(
    query: PaginationQueryDto & {
      classroomId?: string;
      studentId?: string;
      date?: string;
      periodNumber?: number;
    },
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: any = {};
    if (query.classroomId) where.classroomId = query.classroomId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.date) where.date = parseDate(query.date);
    if (query.periodNumber) where.periodNumber = query.periodNumber;

    const [data, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        include: ATTENDANCE_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.attendance.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }
}
