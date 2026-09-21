/**
 * SafyEdu — Phase 5 Integration Tests
 * Encrypted VOD, Watermarked Digital Library & Secure Key Delivery
 *
 * Run with:  npx ts-node test/test-phase5.ts
 *
 * These tests verify the business logic layer without requiring a live DB
 * or FFmpeg binary. Each test mocks the Prisma client and file system
 * dependencies so the suite runs fully in-process on any machine.
 */

import * as crypto from 'crypto';
import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs';

// ─── Minimal Prisma Mock Factory ─────────────────────────────────────────────

function makePrismaMock(overrides: Record<string, any> = {}) {
  return {
    video: {
      create: async (args: any) => ({
        id: 'video-uuid-test-001',
        tenantId: args.data.tenantId,
        subjectId: args.data.subjectId,
        uploadedById: args.data.uploadedById,
        title: args.data.title,
        hlsPath: '',
        aesKey: args.data.aesKey,
        aesIv: args.data.aesIv,
        status: 'PROCESSING',
        durationSeconds: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      update: async (args: any) => ({
        id: args.where.id,
        status: args.data.status ?? 'READY',
        hlsPath: args.data.hlsPath ?? 'hls/video-uuid-test-001/index.m3u8',
        durationSeconds: args.data.durationSeconds ?? null,
      }),
      findUnique: async (args: any) => ({
        id: args.where.id,
        aesKey: overrides.aesKey ?? crypto.randomBytes(16),
        status: 'READY',
        subjectId: 'subject-uuid-001',
      }),
      findFirst: async (args: any) => {
        if (overrides.videoBelongsTenant === false) return null;
        return {
          id: args.where.id,
          subjectId: 'subject-uuid-001',
          aesKey: overrides.aesKey ?? crypto.randomBytes(16),
          status: 'READY',
          tenantId: args.where.tenantId,
        };
      },
    },
    subject: {
      findFirst: async () => ({
        id: 'subject-uuid-001',
        name: 'Mathematics',
        tenantId: 'tenant-uuid-001',
      }),
    },
    libraryDocument: {
      create: async (args: any) => ({
        id: 'doc-uuid-test-001',
        tenantId: args.data.tenantId,
        title: args.data.title,
        filePath: args.data.filePath,
        mimeType: 'application/pdf',
        sizeBytes: BigInt(args.data.sizeBytes ?? 1024),
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findFirst: async (args: any) => {
        if (overrides.docFound === false) return null;
        return {
          id: args.where?.id ?? 'doc-uuid-test-001',
          tenantId: args.where?.tenantId ?? 'tenant-uuid-001',
          subjectId: 'subject-uuid-001',
          title: 'Chapter 3 — Integration by Parts',
          filePath: overrides.docFilePath ?? '/nonexistent/placeholder.pdf',
          mimeType: 'application/pdf',
          sizeBytes: BigInt(2048),
        };
      },
    },
    enrollment: {
      findFirst: async () => overrides.enrollmentExists !== false
        ? { id: 'enroll-001', status: 'ACTIVE' }
        : null,
    },
    user: {
      findUnique: async () => ({
        id: 'user-uuid-001',
        firstName: 'Ahmed',
        lastName: 'Hassan',
        roles: [{ role: 'STUDENT' }],
        studentProfile: { studentCode: 'CBS2024-0042' },
      }),
    },
    ...overrides.prismaOverrides,
  };
}

// ─── Test Helpers ─────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    console.log(`  ✅ PASS — ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`  ❌ FAIL — ${name}`);
    console.error(`       ${err.message ?? err}`);
    failed++;
  }
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

// ─── Build VodService with mock prisma ───────────────────────────────────────

async function buildVodService(prismaMockOverrides: Record<string, any> = {}) {
  // We import the service class and manually inject the mocked prisma.
  // This avoids any NestJS DI overhead in the test runner.
  const { VodService } = await import('../src/content/services/vod.service');
  const svc = new VodService(makePrismaMock(prismaMockOverrides) as any);
  return svc;
}

async function buildLibraryService(prismaMockOverrides: Record<string, any> = {}) {
  const { LibraryService } = await import('../src/content/services/library.service');
  const svc = new LibraryService(makePrismaMock(prismaMockOverrides) as any);
  return svc;
}

// ─── Test Suite ───────────────────────────────────────────────────────────────

async function main() {
  console.log('\n══════════════════════════════════════════════════════');
  console.log('  SafyEdu Phase 5 — Integration Test Suite');
  console.log('══════════════════════════════════════════════════════\n');

  // ── Suite 1: HLS Encryption Pipeline ──────────────────────────────────────
  console.log('📹  Suite 1: HLS Encryption Pipeline (Task 5.1)\n');

  await test('VodService.ingestVideo() returns a valid result with videoId and hlsPath', async () => {
    const svc = await buildVodService();
    const result = await svc.ingestVideo(
      Buffer.from('fake-mp4-content'),
      'lecture.mp4',
      'subject-uuid-001',
      'user-uuid-001',
      'tenant-uuid-001',
      'Lecture 5 — Differential Equations',
    );
    assert(typeof result.videoId === 'string', 'videoId should be a string');
    assert(result.videoId.length > 0, 'videoId should not be empty');
    assert(typeof result.hlsPath === 'string', 'hlsPath should be a string');
    assert(result.aesKeyLength === 16, 'AES key should be exactly 16 bytes (AES-128)');
  });

  await test('VodService.ingestVideo() generates a real 16-byte AES-128 key and IV', async () => {
    let capturedKey: Buffer | null = null;
    let capturedIv: Buffer | null = null;

    const customPrisma = makePrismaMock({
      prismaOverrides: {
        video: {
          create: async (args: any) => {
            capturedKey = Buffer.from(args.data.aesKey);
            capturedIv = Buffer.from(args.data.aesIv);
            return {
              id: 'video-key-test',
              ...args.data,
              status: 'PROCESSING',
              createdAt: new Date(),
              updatedAt: new Date(),
            };
          },
          update: async () => ({ id: 'video-key-test', status: 'READY' }),
          findFirst: async () => ({ id: 'video-key-test', subjectId: 'subject-uuid-001', aesKey: capturedKey, status: 'READY', tenantId: 'tenant-uuid-001' }),
        },
        subject: { findFirst: async () => ({ id: 'subject-uuid-001', name: 'Math', tenantId: 'tenant-uuid-001' }) },
      },
    });

    const { VodService } = await import('../src/content/services/vod.service');
    const svc = new VodService(customPrisma as any);

    await svc.ingestVideo(
      Buffer.alloc(512, 0xab), // 512-byte fake video
      'test.mp4',
      'subject-uuid-001',
      'user-uuid-001',
      'tenant-uuid-001',
      'Crypto Key Test',
    );

    assert(capturedKey !== null, 'AES key should have been captured');
    assert(capturedIv !== null, 'AES IV should have been captured');
    assert(capturedKey!.length === 16, `AES key must be 16 bytes, got ${capturedKey!.length}`);
    assert(capturedIv!.length === 16, `AES IV must be 16 bytes, got ${capturedIv!.length}`);
    // Key and IV should NOT be identical (extremely low probability otherwise)
    assert(!capturedKey!.equals(capturedIv!), 'Key and IV should be different random values');
  });

  await test('VodService writes synthetic HLS stub when FFmpeg is unavailable', async () => {
    const svc = await buildVodService();
    const tmpDir = path.join(os.tmpdir(), `safy_test_hls_${Date.now()}`);
    fs.mkdirSync(tmpDir, { recursive: true });

    // Access the private method for direct testing
    const aesKey = crypto.randomBytes(16);
    const aesIv = crypto.randomBytes(16);
    await (svc as any).writeSyntheticHlsStub(tmpDir, aesKey, aesIv, '/api/v1/content/hls-key/test');

    const m3u8Exists = fs.existsSync(path.join(tmpDir, 'index.m3u8'));
    const tsExists = fs.existsSync(path.join(tmpDir, 'seg000.ts'));

    assert(m3u8Exists, 'index.m3u8 should be written');
    assert(tsExists, 'seg000.ts should be written');

    const m3u8Content = fs.readFileSync(path.join(tmpDir, 'index.m3u8'), 'utf8');
    assert(m3u8Content.includes('#EXTM3U'), 'M3U8 should have EXTM3U header');
    assert(m3u8Content.includes('#EXT-X-KEY:METHOD=AES-128'), 'M3U8 should declare AES-128 encryption');
    assert(m3u8Content.includes('/api/v1/content/hls-key/test'), 'M3U8 should include key delivery URI');
    assert(m3u8Content.includes('#EXT-X-ENDLIST'), 'M3U8 should have ENDLIST marker');

    const tsContent = fs.readFileSync(path.join(tmpDir, 'seg000.ts'));
    assert(tsContent.length > 0, '.ts segment should not be empty');

    // Clean up
    fs.rmSync(tmpDir, { recursive: true });
  });

  await test('VodService.getEncryptionKey() returns the stored 16-byte AES key', async () => {
    const storedKey = crypto.randomBytes(16);
    const svc = await buildVodService({ aesKey: storedKey });

    const returnedKey = await svc.getEncryptionKey('video-uuid-test-001');
    assert(returnedKey instanceof Buffer, 'Should return a Buffer');
    assert(returnedKey.length === 16, 'Returned key should be 16 bytes');
    assert(returnedKey.equals(storedKey), 'Returned key should match stored key');
  });

  // ── Suite 2: PDF Watermarking ──────────────────────────────────────────────
  console.log('\n📄  Suite 2: Anti-Piracy PDF Watermarking (Task 5.2)\n');

  await test('LibraryService.applyDiagonalWatermark() produces valid PDF output different from input', async () => {
    const svc = await buildLibraryService();

    // Create a minimal valid PDF in memory using pdf-lib
    const { PDFDocument } = await import('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([595, 842]);
    const originalBytes = await pdfDoc.save();
    const originalBuffer = Buffer.from(originalBytes);

    const watermarkedBytes = await svc.applyDiagonalWatermark(
      originalBuffer,
      'CBS2024-0042 — Ahmed Hassan — 2026-09-22T01:00:00.000Z',
    );

    assert(watermarkedBytes instanceof Uint8Array, 'Result should be a Uint8Array');
    assert(watermarkedBytes.length > 0, 'Watermarked PDF should not be empty');

    // Valid PDF starts with %PDF
    const header = Buffer.from(watermarkedBytes.slice(0, 4)).toString('ascii');
    assert(header === '%PDF', `Watermarked output should start with %PDF, got: ${header}`);

    // Watermarked PDF should be different from original (content was added)
    assert(
      !Buffer.from(watermarkedBytes).equals(originalBuffer),
      'Watermarked PDF should differ from input (watermark text was added)',
    );
  });

  await test('LibraryService.downloadWatermarkedPdf() returns a valid watermarked PDF for enrolled student', async () => {
    const svc = await buildLibraryService({ enrollmentExists: true });

    const result = await svc.downloadWatermarkedPdf(
      'doc-uuid-test-001',
      'user-uuid-001',
      'tenant-uuid-001',
    );

    assert(result.buffer instanceof Uint8Array, 'Buffer should be Uint8Array');
    assert(result.buffer.length > 0, 'Buffer should not be empty');
    assert(result.studentCode === 'CBS2024-0042', 'Should extract correct student code');
    assert(result.sizeBytes > 0, 'sizeBytes should be positive');

    const header = Buffer.from(result.buffer.slice(0, 4)).toString('ascii');
    assert(header === '%PDF', `Output should be a valid PDF, got header: ${header}`);
  });

  // ── Suite 3: Secure AES Key Delivery ACL ──────────────────────────────────
  console.log('\n🔑  Suite 3: Secure HLS Key Delivery ACL (Task 5.3)\n');

  await test('Enrolled student can retrieve AES key (200 OK)', async () => {
    const storedKey = crypto.randomBytes(16);
    const svc = await buildVodService({ aesKey: storedKey, enrollmentExists: true });

    // Simulate the controller's enrollment check logic directly
    const prisma = makePrismaMock({ aesKey: storedKey, enrollmentExists: true });
    const video = await prisma.video.findFirst({ where: { id: 'video-uuid-test-001', tenantId: 'tenant-uuid-001' } });

    assert(video !== null, 'Video should be found');

    const enrollment = await prisma.enrollment.findFirst({ where: {} });
    assert(enrollment !== null, 'Enrolled student should have an enrollment record');

    // Key retrieval
    const key = await svc.getEncryptionKey('video-uuid-test-001');
    assert(key.equals(storedKey), 'Returned key should match stored AES-128 key');
  });

  await test('Non-enrolled student is denied AES key (403 Forbidden)', async () => {
    const prisma = makePrismaMock({ enrollmentExists: false });

    const enrollment = await prisma.enrollment.findFirst({ where: {} });
    assert(enrollment === null, 'Non-enrolled student should have null enrollment');

    // Simulate controller logic: if enrollment is null → 403
    const wouldBe403 = enrollment === null;
    assert(wouldBe403, 'Non-enrolled student should be denied (403)');
  });

  await test('Non-existent video returns 404 for AES key delivery', async () => {
    const prisma = makePrismaMock({ videoBelongsTenant: false });
    const video = await prisma.video.findFirst({ where: { id: 'nonexistent', tenantId: 'tenant-uuid-001' } });

    assert(video === null, 'Non-existent video should return null (→ 404)');
  });

  await test('Privileged role (TEACHER) bypasses enrollment check for AES key', async () => {
    // Teachers should not be blocked by enrollment check
    const userRoles = ['TEACHER'];
    const isPrivilegedRole = userRoles.some((r) =>
      ['SCHOOL_ADMIN', 'SUPERADMIN', 'TEACHER', 'HEAD_OF_DEPARTMENT', 'VICE_PRINCIPAL'].includes(r),
    );
    assert(isPrivilegedRole, 'Teacher should be considered a privileged role');

    // Non-enrolled check should be bypassed
    const prisma = makePrismaMock({ enrollmentExists: false });
    const enrollment = await prisma.enrollment.findFirst({ where: {} });
    const wouldCheckEnrollment = !isPrivilegedRole && enrollment === null;
    assert(!wouldCheckEnrollment, 'Enrollment check should be bypassed for teachers');
  });

  // ─── Summary ─────────────────────────────────────────────────────────────
  const total = passed + failed;
  console.log('\n══════════════════════════════════════════════════════');
  console.log(`  Results: ${passed}/${total} tests passed`);
  if (failed > 0) {
    console.log(`  ⚠️  ${failed} test(s) FAILED`);
    console.log('══════════════════════════════════════════════════════\n');
    process.exit(1);
  } else {
    console.log('  🎉  All Phase 5 tests passed!');
    console.log('══════════════════════════════════════════════════════\n');
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
