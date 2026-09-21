-- Migration: 20260922000002_add_content_vod_library
-- Phase 5: Encrypted VOD (HLS+AES-128) and Watermarked Digital Library

-- Create VideoStatus enum
DO $$ BEGIN
  CREATE TYPE "VideoStatus" AS ENUM ('PROCESSING', 'READY', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create videos table
CREATE TABLE IF NOT EXISTS "videos" (
    "id"              UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId"        UUID NOT NULL,
    "subjectId"       UUID,
    "uploadedById"    UUID NOT NULL,
    "title"           TEXT NOT NULL,
    "description"     TEXT,
    "hlsPath"         TEXT NOT NULL,
    "aesKey"          BYTEA NOT NULL,
    "aesIv"           BYTEA NOT NULL,
    "status"          "VideoStatus" NOT NULL DEFAULT 'PROCESSING',
    "durationSeconds" INTEGER,
    "fileSizeBytes"   BIGINT,
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "videos_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "videos_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "videos_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "videos_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "videos_tenantId_subjectId_idx" ON "videos"("tenantId", "subjectId");
CREATE INDEX IF NOT EXISTS "videos_tenantId_status_idx" ON "videos"("tenantId", "status");

-- Create library_documents table
CREATE TABLE IF NOT EXISTS "library_documents" (
    "id"           UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId"     UUID NOT NULL,
    "subjectId"    UUID,
    "uploadedById" UUID NOT NULL,
    "title"        TEXT NOT NULL,
    "description"  TEXT,
    "filePath"     TEXT NOT NULL,
    "mimeType"     TEXT NOT NULL DEFAULT 'application/pdf',
    "sizeBytes"    BIGINT,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_documents_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "library_documents_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "library_documents_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "library_documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "library_documents_tenantId_subjectId_idx" ON "library_documents"("tenantId", "subjectId");
