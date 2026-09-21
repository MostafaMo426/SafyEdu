import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
  Res,
  Version,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { VodService } from '../services/vod.service';
import { LibraryService } from '../services/library.service';

const UPLOADS_DOCS_DIR = path.resolve(process.cwd(), 'uploads', 'docs');
const UPLOADS_HLS_DIR = path.resolve(process.cwd(), 'uploads', 'hls');

// Ensure upload directories exist on module load
[UPLOADS_DOCS_DIR, UPLOADS_HLS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

/** Privileged system roles that bypass student enrollment checks */
const PRIVILEGED_ROLES = [
  'SCHOOL_ADMIN',
  'SUPERADMIN',
  'TEACHER',
  'HEAD_OF_DEPARTMENT',
  'VICE_PRINCIPAL',
  'LIBRARIAN',
];

@ApiTags('Content Hub — VOD & Library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'content', version: '1' })
export class DeliveryController {
  private readonly logger = new Logger(DeliveryController.name);

  constructor(
    private readonly vodService: VodService,
    private readonly libraryService: LibraryService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  //  Task 5.1 — POST /api/v1/content/upload-video
  //  Teacher / Admin uploads a raw video → VodService transcodes to HLS+AES-128
  //
  //  Fastify does not have a built-in Multer equivalent.
  //  We use req.file() from @fastify/multipart (registered in main.ts).
  //  The raw buffer is streamed into memory and passed to VodService.
  // ─────────────────────────────────────────────────────────────────────────

  @Post('upload-video')
  @ApiOperation({
    summary: 'Upload & encrypt a video lecture (HLS AES-128)',
    description:
      'Accepts a raw MP4/MOV multipart upload from an authenticated teacher or admin. ' +
      'The video is transcoded into AES-128 encrypted HLS (.m3u8 + .ts segments) via FFmpeg. ' +
      'The 16-byte AES key is stored in PostgreSQL and served exclusively via ' +
      '/hls-key/:videoId which enforces student enrollment checks at runtime.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'subjectId', 'title'],
      properties: {
        file: { type: 'string', format: 'binary', description: 'Raw video file (MP4, MOV, MKV)' },
        subjectId: { type: 'string', format: 'uuid' },
        title: { type: 'string', example: 'Lecture 5 — Differential Equations' },
        description: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Video ingested and HLS pipeline initiated' })
  @ApiResponse({ status: 400, description: 'No file provided or invalid payload' })
  @ApiResponse({ status: 403, description: 'Not authorized to upload content' })
  @HttpCode(HttpStatus.CREATED)
  async uploadVideo(@Request() req: any) {
    // @fastify/multipart: iterate parts()
    const isMultipart = req.isMultipart?.();
    if (!isMultipart) {
      throw new BadRequestException('Request must be multipart/form-data');
    }

    let fileBuffer: Buffer | null = null;
    let originalFilename = 'upload.mp4';
    let subjectId = '';
    let title = '';
    let description: string | undefined;

    // Collect all parts from the Fastify multipart stream
    const parts = (req as any).parts();
    for await (const part of parts) {
      if (part.type === 'file' && part.fieldname === 'file') {
        const chunks: Buffer[] = [];
        for await (const chunk of part.file) {
          chunks.push(chunk);
        }
        fileBuffer = Buffer.concat(chunks);
        originalFilename = part.filename ?? originalFilename;
      } else if (part.type === 'field') {
        switch (part.fieldname) {
          case 'subjectId': subjectId = part.value as string; break;
          case 'title': title = part.value as string; break;
          case 'description': description = part.value as string; break;
        }
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('No video file provided in "file" field');
    }
    if (!subjectId) throw new BadRequestException('subjectId is required');
    if (!title) throw new BadRequestException('title is required');

    const tenantId: string = req.user?.tenantId;
    const uploadedById: string = req.user?.userId;

    return this.vodService.ingestVideo(
      fileBuffer,
      originalFilename,
      subjectId,
      uploadedById,
      tenantId,
      title,
      description,
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Task 5.3 — GET /api/v1/content/hls-key/:videoId
  //  Secure AES-128 key delivery — enrollment-gated
  // ─────────────────────────────────────────────────────────────────────────

  @Get('hls-key/:videoId')
  @ApiOperation({
    summary: 'Secure AES-128 key delivery for encrypted HLS video',
    description:
      'Returns the raw 16-byte AES-128 decryption key for the given video. ' +
      'Access is enforced by JWT + active student enrollment in the video\'s subject. ' +
      'Teachers, HODs, and Admins have unconditional access. ' +
      'This URL appears in the #EXT-X-KEY tag of every .m3u8 playlist and is ' +
      'requested automatically by hls.js and native HLS players (AVPlayer, ExoPlayer).',
  })
  @ApiResponse({ status: 200, description: 'Raw 16-byte AES-128 key (application/octet-stream)' })
  @ApiResponse({ status: 403, description: 'Not enrolled in this subject' })
  @ApiResponse({ status: 404, description: 'Video not found' })
  async getHlsKey(
    @Param('videoId') videoId: string,
    @Request() req: any,
    @Res() res: any, // FastifyReply
  ) {
    const requestingUserId: string = req.user?.userId;
    const tenantId: string = req.user?.tenantId;
    const userRoles: string[] = req.user?.roles ?? [];

    // ── 1. Fetch video (existence + tenant scoping) ───────────────────────
    const prisma = this.vodService['prisma'] as any;
    const video = await prisma.video.findFirst({
      where: { id: videoId, tenantId },
      select: { subjectId: true, aesKey: true, status: true },
    });

    if (!video) {
      return res.status(404).send({ statusCode: 404, message: `Video ${videoId} not found` });
    }

    // ── 2. ACL — Enrollment check for students ────────────────────────────
    const isPrivilegedRole = userRoles.some((r) => PRIVILEGED_ROLES.includes(r));

    if (!isPrivilegedRole && video.subjectId) {
      const enrollment = await prisma.enrollment.findFirst({
        where: {
          studentProfile: { userId: requestingUserId },
          withdrawnAt: null, // Not withdrawn = actively enrolled
          classroom: {
            tenantId,
            timetableSlots: { some: { subjectId: video.subjectId } },
          },
        },
      });

      if (!enrollment) {
        this.logger.warn(
          `[DeliveryController] User ${requestingUserId} denied AES key for video ${videoId} — not enrolled`,
        );
        return res.status(403).send({
          statusCode: 403,
          message: 'Forbidden: You are not enrolled in the subject for this video',
        });
      }
    }

    // ── 3. Return raw 16-byte AES-128 key ────────────────────────────────
    const keyBuffer = Buffer.from(video.aesKey);
    this.logger.log(
      `[DeliveryController] AES-128 key delivered for video ${videoId} → user ${requestingUserId}`,
    );

    return res
      .status(200)
      .header('Content-Type', 'application/octet-stream')
      .header('Content-Length', String(keyBuffer.length))
      .header('Cache-Control', 'no-store, no-cache, must-revalidate')
      .send(keyBuffer);
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Task 5.2 — POST /api/v1/content/upload-pdf
  //  Admin / Teacher uploads a PDF to the digital library
  // ─────────────────────────────────────────────────────────────────────────

  @Post('upload-pdf')
  @ApiOperation({
    summary: 'Upload a PDF to the encrypted digital library',
    description:
      'Stores a PDF on disk and registers it in the database. ' +
      'The raw file is NEVER served to clients — all downloads go through ' +
      '/download-pdf/:docId which stamps a per-student forensic watermark on every page.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'subjectId', 'title'],
      properties: {
        file: { type: 'string', format: 'binary', description: 'PDF file (application/pdf)' },
        subjectId: { type: 'string', format: 'uuid' },
        title: { type: 'string', example: 'Chapter 3 — Integration by Parts' },
        description: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Document registered in library' })
  @ApiResponse({ status: 400, description: 'Only PDF files are accepted' })
  @HttpCode(HttpStatus.CREATED)
  async uploadPdf(@Request() req: any) {
    const isMultipart = req.isMultipart?.();
    if (!isMultipart) {
      throw new BadRequestException('Request must be multipart/form-data');
    }

    let fileBuffer: Buffer | null = null;
    let originalFilename = 'document.pdf';
    let mimeType = 'application/pdf';
    let subjectId = '';
    let title = '';
    let description: string | undefined;

    const parts = (req as any).parts();
    for await (const part of parts) {
      if (part.type === 'file' && part.fieldname === 'file') {
        mimeType = part.mimetype ?? 'application/pdf';
        if (mimeType !== 'application/pdf') {
          throw new BadRequestException('Only PDF files are accepted (application/pdf)');
        }
        const chunks: Buffer[] = [];
        for await (const chunk of part.file) {
          chunks.push(chunk);
        }
        fileBuffer = Buffer.concat(chunks);
        originalFilename = part.filename ?? originalFilename;
      } else if (part.type === 'field') {
        switch (part.fieldname) {
          case 'subjectId': subjectId = part.value as string; break;
          case 'title': title = part.value as string; break;
          case 'description': description = part.value as string; break;
        }
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('No PDF file provided in "file" field');
    }
    if (!subjectId) throw new BadRequestException('subjectId is required');
    if (!title) throw new BadRequestException('title is required');

    // Write file to disk with a unique name
    const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.pdf`;
    const absolutePath = path.join(UPLOADS_DOCS_DIR, uniqueName);
    fs.writeFileSync(absolutePath, fileBuffer);

    const relativePath = path.relative(process.cwd(), absolutePath);
    const tenantId: string = req.user?.tenantId;
    const uploadedById: string = req.user?.userId;

    return this.libraryService.registerDocument(
      relativePath,
      originalFilename,
      fileBuffer.length,
      subjectId,
      uploadedById,
      tenantId,
      title,
      description,
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Task 5.2 — GET /api/v1/content/download-pdf/:docId
  //  Per-student forensically watermarked PDF streaming
  // ─────────────────────────────────────────────────────────────────────────

  @Get('download-pdf/:docId')
  @ApiOperation({
    summary: 'Download a forensically watermarked PDF from the digital library',
    description:
      'Fetches the PDF and stamps a diagonal text watermark on EVERY page containing ' +
      'the student code, full name, and download timestamp at 30% opacity and 30° angle. ' +
      'Students can only access PDFs linked to subjects they are enrolled in. ' +
      'The per-student stamp makes each download uniquely traceable for anti-piracy.',
  })
  @ApiResponse({
    status: 200,
    description: 'Watermarked PDF bytes streamed as application/pdf',
  })
  @ApiResponse({ status: 403, description: 'Not enrolled in subject' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async downloadPdf(
    @Param('docId') docId: string,
    @Request() req: any,
    @Res() res: any, // FastifyReply
  ) {
    const requestingUserId: string = req.user?.userId;
    const tenantId: string = req.user?.tenantId;

    const result = await this.libraryService.downloadWatermarkedPdf(
      docId,
      requestingUserId,
      tenantId,
    );

    this.logger.log(
      `[DeliveryController] Watermarked PDF "${result.title}" sent to ${result.studentCode} (${result.sizeBytes} bytes)`,
    );

    return res
      .status(200)
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="${encodeURIComponent(result.title)}.pdf"`)
      .header('Content-Length', String(result.sizeBytes))
      .header('Cache-Control', 'no-store, no-cache, must-revalidate')
      .header('X-Watermark-StudentCode', result.studentCode)
      .send(Buffer.from(result.buffer));
  }
}
