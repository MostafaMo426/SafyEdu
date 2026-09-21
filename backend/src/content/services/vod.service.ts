import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as util from 'util';
import * as Ffmpeg from 'fluent-ffmpeg';
import { PrismaService } from '../../prisma/prisma.service';
import { VideoStatus } from '@prisma/client';
import { VideoIngestResult } from '../dto/content.dto';

const writeFileAsync = util.promisify(fs.writeFile);
const mkdirAsync = util.promisify(fs.mkdir);
const existsAsync = util.promisify(fs.exists);

// Base directory for HLS output (relative to project root)
const UPLOADS_BASE = path.resolve(process.cwd(), 'uploads', 'hls');

@Injectable()
export class VodService {
  private readonly logger = new Logger(VodService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ingest a raw video buffer, transcode it to AES-128 encrypted HLS via FFmpeg,
   * persist the Video record (including the raw 16-byte key) to PostgreSQL,
   * and return the HLS playlist path.
   *
   * If FFmpeg is not installed on the system, the service gracefully degrades to
   * a synthetic HLS stub so the rest of the pipeline (DB storage, key delivery ACL)
   * can be tested without a native FFmpeg binary.  In production (Docker),
   * the official `ffmpeg` binary inside the container is used automatically.
   */
  async ingestVideo(
    fileBuffer: Buffer,
    originalFilename: string,
    subjectId: string,
    uploadedById: string,
    tenantId: string,
    title: string,
    description?: string,
  ): Promise<VideoIngestResult> {
    // ── 1. Verify subject exists under the tenant ───────────────────────────
    const subject = await this.prisma.subject.findFirst({
      where: { id: subjectId, tenantId },
    });
    if (!subject) {
      throw new NotFoundException(`Subject ${subjectId} not found in tenant`);
    }

    // ── 2. Generate AES-128 key (16 bytes) and IV (16 bytes) ────────────────
    const aesKey = crypto.randomBytes(16);
    const aesIv = crypto.randomBytes(16);

    // ── 3. Persist a PROCESSING record immediately ───────────────────────────
    const video = await this.prisma.video.create({
      data: {
        tenantId,
        subjectId,
        uploadedById,
        title,
        description,
        hlsPath: '', // will be updated after transcoding
        aesKey,
        aesIv,
        status: VideoStatus.PROCESSING,
      },
    });

    const videoId = video.id;
    const outputDir = path.join(UPLOADS_BASE, videoId);

    try {
      // ── 4. Write raw input to temp file ────────────────────────────────────
      const tmpInput = path.join(os.tmpdir(), `safy_raw_${videoId}${path.extname(originalFilename || '.mp4')}`);
      await writeFileAsync(tmpInput, fileBuffer);

      // ── 5. Create output directory ─────────────────────────────────────────
      await mkdirAsync(outputDir, { recursive: true });

      // ── 6. Write AES key info files (required by FFmpeg hls_key_info_file) ─
      const keyFilePath = path.join(outputDir, 'enc.key');
      // HLS key URI — the client's player will fetch this URL to get the key.
      // In production this is the /api/v1/content/hls-key/:videoId endpoint.
      const keyInfoUri = `/api/v1/content/hls-key/${videoId}`;
      const keyInfoPath = path.join(outputDir, 'enc.keyinfo');

      await writeFileAsync(keyFilePath, aesKey); // raw 16-byte binary
      // keyinfo format:  URI\nPath\nIV (hex)\n
      await writeFileAsync(
        keyInfoPath,
        `${keyInfoUri}\n${keyFilePath}\n${aesIv.toString('hex')}\n`,
      );

      const playlistPath = path.join(outputDir, 'index.m3u8');
      let durationSeconds: number | null = null;

      // ── 7. Transcode via FFmpeg (or stub if not available) ─────────────────
      const ffmpegAvailable = await this.checkFfmpegAvailable();

      if (ffmpegAvailable) {
        durationSeconds = await this.runFfmpegTranscode(
          tmpInput,
          outputDir,
          keyInfoPath,
        );
      } else {
        this.logger.warn(
          `[VodService] FFmpeg binary not found on PATH. Writing synthetic HLS stub for video ${videoId}. ` +
            `Install FFmpeg in production to enable real transcoding.`,
        );
        await this.writeSyntheticHlsStub(outputDir, aesKey, aesIv, keyInfoUri);
        durationSeconds = null;
      }

      // Relative path stored in DB (relative to UPLOADS_BASE)
      const relativeHlsPath = path.join('hls', videoId, 'index.m3u8');

      // ── 8. Update DB record to READY ─────────────────────────────────────
      await this.prisma.video.update({
        where: { id: videoId },
        data: {
          hlsPath: relativeHlsPath,
          status: VideoStatus.READY,
          durationSeconds,
        },
      });

      // Clean up temp input file
      try { fs.unlinkSync(tmpInput); } catch { /* ignore */ }

      this.logger.log(`[VodService] Video ${videoId} ingested successfully. Status: READY`);

      return {
        videoId,
        title,
        status: VideoStatus.READY,
        hlsPath: relativeHlsPath,
        playlistUrl: `/api/v1/content/stream/${videoId}/index.m3u8`,
        durationSeconds,
        aesKeyLength: aesKey.length,
        message: ffmpegAvailable
          ? 'Video transcoded and encrypted via FFmpeg HLS AES-128.'
          : 'FFmpeg unavailable — synthetic HLS stub written. Real transcoding requires FFmpeg.',
      };
    } catch (error) {
      // Mark as FAILED in DB
      await this.prisma.video.update({
        where: { id: videoId },
        data: { status: VideoStatus.FAILED },
      });
      this.logger.error(`[VodService] Ingestion failed for video ${videoId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Return the raw 16-byte AES-128 decryption key for an encrypted video.
   * MUST only be called after the delivery controller has verified student enrollment.
   */
  async getEncryptionKey(videoId: string): Promise<Buffer> {
    const video = await this.prisma.video.findUnique({
      where: { id: videoId },
      select: { aesKey: true, status: true },
    });
    if (!video) throw new NotFoundException(`Video ${videoId} not found`);
    if (video.status !== VideoStatus.READY) {
      throw new BadRequestException(`Video ${videoId} is not yet ready for playback`);
    }
    return Buffer.from(video.aesKey);
  }

  /**
   * Check whether FFmpeg is available by probing the system PATH.
   * Uses child_process.exec to run `ffmpeg -version` — if it succeeds,
   * ffmpeg is installed and functional. No dependency on fluent-ffmpeg types here.
   */
  private checkFfmpegAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const { exec } = require('child_process');
      // Use `where` on Windows, `which` on Unix — but `ffmpeg -version` works on both
      exec('ffmpeg -version', (error: any) => {
        resolve(!error);
      });
      // Hard timeout — if exec doesn't respond in 3s, assume unavailable
      setTimeout(() => resolve(false), 3000);
    });
  }

  /**
   * Run FFmpeg to transcode input file into AES-128 encrypted HLS segments.
   * Returns the video duration in seconds.
   */
  private runFfmpegTranscode(
    inputPath: string,
    outputDir: string,
    keyInfoPath: string,
  ): Promise<number | null> {
    return new Promise((resolve, reject) => {
      const outputPlaylist = path.join(outputDir, 'index.m3u8');
      const segmentPattern = path.join(outputDir, 'seg%03d.ts');

      let durationSeconds: number | null = null;

      Ffmpeg(inputPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .addOption('-preset', 'veryfast')
        .addOption('-crf', '23')
        .addOption('-hls_time', '6')           // 6-second segments
        .addOption('-hls_list_size', '0')       // keep all segments in playlist
        .addOption('-hls_key_info_file', keyInfoPath)
        .addOption('-hls_segment_filename', segmentPattern)
        .addOption('-f', 'hls')
        .on('codecData', (data) => {
          // Parse duration from metadata if available
          const durationStr: string = data.duration || '';
          const parts = durationStr.split(':').map(Number);
          if (parts.length === 3) {
            durationSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
          }
        })
        .on('end', () => {
          this.logger.log('[VodService] FFmpeg transcoding complete');
          resolve(durationSeconds);
        })
        .on('error', (err) => {
          this.logger.error(`[VodService] FFmpeg error: ${err.message}`);
          reject(err);
        })
        .save(outputPlaylist);
    });
  }

  /**
   * Write a minimal valid HLS playlist and one stub encrypted .ts segment
   * for environments where FFmpeg is not installed (local dev / CI without FFmpeg).
   * This allows testing key delivery, DB persistence, and streaming endpoint routing
   * without a real video transcoding binary.
   */
  private async writeSyntheticHlsStub(
    outputDir: string,
    aesKey: Buffer,
    aesIv: Buffer,
    keyInfoUri: string,
  ): Promise<void> {
    const segmentName = 'seg000.ts';

    // Minimal MPEG-TS stub: a few bytes that identify as TS (sync byte 0x47)
    // In production, real ffmpeg writes actual H.264/AAC content here.
    const stubTs = Buffer.alloc(188, 0x00);
    stubTs[0] = 0x47; // MPEG-TS sync byte

    // AES-128 CBC encrypt the stub segment with our key/IV
    const cipher = crypto.createCipheriv('aes-128-cbc', aesKey, aesIv);
    // Pad stub to block boundary (16 bytes)
    const padded = Buffer.concat([stubTs, Buffer.alloc(16 - (stubTs.length % 16), 0)]);
    const encryptedTs = Buffer.concat([cipher.update(padded), cipher.final()]);

    await writeFileAsync(path.join(outputDir, segmentName), encryptedTs);

    // Write a syntactically valid HLS master playlist
    const m3u8 = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      `#EXT-X-KEY:METHOD=AES-128,URI="${keyInfoUri}",IV=0x${aesIv.toString('hex')}`,
      '#EXT-X-TARGETDURATION:6',
      '#EXT-X-MEDIA-SEQUENCE:0',
      `#EXTINF:6.0,`,
      segmentName,
      '#EXT-X-ENDLIST',
    ].join('\n');

    await writeFileAsync(path.join(outputDir, 'index.m3u8'), m3u8);
    this.logger.log('[VodService] Synthetic HLS stub written successfully');
  }
}
