import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsString, IsOptional } from 'class-validator';

export class UploadVideoDto {
  @ApiProperty({ description: 'Subject ID this video belongs to', format: 'uuid' })
  @IsUUID()
  subjectId: string;

  @ApiProperty({ description: 'Video title', example: 'Lecture 5 — Differential Equations' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: 'Optional description or learning objectives' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UploadDocumentDto {
  @ApiProperty({ description: 'Subject ID this document belongs to', format: 'uuid' })
  @IsUUID()
  subjectId: string;

  @ApiProperty({ description: 'Document title', example: 'Chapter 3 — Integration by Parts' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ description: 'Optional description' })
  @IsOptional()
  @IsString()
  description?: string;
}

export interface VideoIngestResult {
  videoId: string;
  title: string;
  status: string;
  hlsPath: string;
  playlistUrl: string;
  durationSeconds: number | null;
  aesKeyLength: number;
  message: string;
}

export interface WatermarkedPdfResult {
  documentId: string;
  title: string;
  studentCode: string;
  buffer: Uint8Array;
  sizeBytes: number;
}
