import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as util from 'util';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { PrismaService } from '../../prisma/prisma.service';
import { SystemRole } from '@prisma/client';
import { WatermarkedPdfResult } from '../dto/content.dto';

const readFileAsync = util.promisify(fs.readFile);
const UPLOADS_BASE = path.resolve(process.cwd(), 'uploads', 'docs');

@Injectable()
export class LibraryService {
  private readonly logger = new Logger(LibraryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Register an uploaded PDF document in the database.
   * The PDF is already written to disk by the controller via Multer.
   */
  async registerDocument(
    filePath: string,
    originalFilename: string,
    sizeBytes: number,
    subjectId: string,
    uploadedById: string,
    tenantId: string,
    title: string,
    description?: string,
  ) {
    const subject = await this.prisma.subject.findFirst({
      where: { id: subjectId, tenantId },
    });
    if (!subject) {
      throw new NotFoundException(`Subject ${subjectId} not found in tenant`);
    }

    const doc = await this.prisma.libraryDocument.create({
      data: {
        tenantId,
        subjectId,
        uploadedById,
        title,
        description,
        filePath,
        mimeType: 'application/pdf',
        sizeBytes: BigInt(sizeBytes),
      },
    });

    this.logger.log(`[LibraryService] Registered document ${doc.id}: "${title}"`);
    return {
      documentId: doc.id,
      title: doc.title,
      filePath: doc.filePath,
      sizeBytes: Number(doc.sizeBytes),
    };
  }

  /**
   * Return a per-student dynamically watermarked PDF buffer.
   *
   * Anti-piracy measures:
   *  - A diagonal text watermark stamped on EVERY page.
   *  - Watermark text: "<studentCode> — <fullName> — <ISO timestamp>"
   *  - Rendered at 30° angle, 30% opacity in Helvetica Bold.
   *  - The student code and timestamp make each download forensically traceable.
   *
   * @param documentId  UUID of the LibraryDocument record
   * @param requestingUserId  The authenticated user's ID (student or teacher)
   * @param tenantId  The requesting user's tenant
   */
  async downloadWatermarkedPdf(
    documentId: string,
    requestingUserId: string,
    tenantId: string,
  ): Promise<WatermarkedPdfResult> {
    // ── 1. Fetch document metadata ──────────────────────────────────────────
    const doc = await this.prisma.libraryDocument.findFirst({
      where: { id: documentId, tenantId },
    });
    if (!doc) {
      throw new NotFoundException(`Document ${documentId} not found`);
    }

    // ── 2. Fetch requesting user profile for watermark text ─────────────────
    const user = await this.prisma.user.findUnique({
      where: { id: requestingUserId },
      select: {
        id: true,
        firstNameAr: true,
        lastNameAr: true,
        firstNameEn: true,
        lastNameEn: true,
        roles: {
          where: { tenantId },
          select: { role: { select: { systemRole: true } } },
        },
        studentProfile: {
          select: { studentCode: true },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('Requesting user not found');
    }

    // ── 3. ACL check — students must be enrolled in the subject ────────────
    const isStudentRole = user.roles.some((r) => r.role.systemRole === SystemRole.STUDENT);
    if (isStudentRole) {
      const enrolled = await this.checkStudentEnrolledInSubject(
        requestingUserId,
        doc.subjectId,
        tenantId,
      );
      if (!enrolled) {
        throw new ForbiddenException(
          'You are not enrolled in the subject that owns this document',
        );
      }
    }

    // ── 4. Read the PDF from disk ───────────────────────────────────────────
    let pdfBuffer: Buffer;
    const absolutePath = path.isAbsolute(doc.filePath)
      ? doc.filePath
      : path.resolve(process.cwd(), doc.filePath);

    if (!fs.existsSync(absolutePath)) {
      // Graceful degradation: generate a minimal valid placeholder PDF for testing
      this.logger.warn(
        `[LibraryService] PDF file not found on disk: ${absolutePath}. Generating placeholder.`,
      );
      pdfBuffer = await this.generatePlaceholderPdf(doc.title);
    } else {
      pdfBuffer = await readFileAsync(absolutePath);
    }

    // ── 5. Apply per-student diagonal watermark with pdf-lib ────────────────
    const studentCode = user.studentProfile?.studentCode ?? user.id.slice(0, 8).toUpperCase();
    // Prefer English name for watermark; fall back to Arabic name
    const fullName = (
      user.firstNameEn
        ? `${user.firstNameEn} ${user.lastNameEn ?? ''}`.trim()
        : `${user.firstNameAr} ${user.lastNameAr}`.trim()
    );
    const timestamp = new Date().toISOString();
    const watermarkText = `${studentCode} — ${fullName} — ${timestamp}`;

    const watermarkedBuffer = await this.applyDiagonalWatermark(
      pdfBuffer,
      watermarkText,
    );

    this.logger.log(
      `[LibraryService] Watermarked PDF "${doc.title}" served to ${studentCode}`,
    );

    return {
      documentId: doc.id,
      title: doc.title,
      studentCode,
      buffer: watermarkedBuffer,
      sizeBytes: watermarkedBuffer.byteLength,
    };
  }

  /**
   * Stamp a diagonal repeating watermark on every page of the given PDF.
   *
   * @param pdfBuffer  Raw PDF bytes
   * @param text       Watermark string (studentCode + name + timestamp)
   * @returns          Modified PDF bytes
   */
  async applyDiagonalWatermark(
    pdfBuffer: Buffer | Uint8Array,
    text: string,
  ): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pages = pdfDoc.getPages();
    const fontSize = 18;
    const opacity = 0.30;

    for (const page of pages) {
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(text, fontSize);

      // Draw the watermark 3 times at different vertical positions for full coverage
      const positions = [
        { x: (width - textWidth) / 2, y: height * 0.25 },
        { x: (width - textWidth) / 2, y: height * 0.50 },
        { x: (width - textWidth) / 2, y: height * 0.75 },
      ];

      for (const pos of positions) {
        page.drawText(text, {
          x: pos.x,
          y: pos.y,
          size: fontSize,
          font,
          color: rgb(0.6, 0.1, 0.1), // Dark red
          opacity,
          rotate: degrees(30), // 30° diagonal
        });
      }
    }

    return pdfDoc.save();
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async checkStudentEnrolledInSubject(
    userId: string,
    subjectId: string | null,
    tenantId: string,
  ): Promise<boolean> {
    if (!subjectId) return true; // No subject restriction — accessible to all

    // A student is enrolled if they are in a classroom (in this tenant)
    // that has a TimetableSlot for this subject AND they haven't withdrawn.
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        studentProfile: { userId },
        withdrawnAt: null,          // Not withdrawn = active
        classroom: {
          tenantId,
          timetableSlots: {
            some: { subjectId },
          },
        },
      },
    });
    return enrollment !== null;
  }

  /**
   * Generate a minimal valid PDF as a placeholder when the physical file is missing.
   * Used in dev/test environments where no actual PDF has been uploaded.
   */
  private async generatePlaceholderPdf(title: string): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    page.drawText(`[PLACEHOLDER] ${title}`, {
      x: 50,
      y: 750,
      size: 24,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
    page.drawText('This document placeholder is generated because the original PDF', {
      x: 50, y: 700, size: 12, font, color: rgb(0.5, 0.5, 0.5),
    });
    page.drawText('file was not found on disk. Upload the actual PDF to replace this.', {
      x: 50, y: 680, size: 12, font, color: rgb(0.5, 0.5, 0.5),
    });
    const bytes = await pdfDoc.save();
    return Buffer.from(bytes);
  }
}
