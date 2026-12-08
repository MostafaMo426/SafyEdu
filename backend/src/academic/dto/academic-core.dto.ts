import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsUUID,
  IsInt,
  IsOptional,
  IsEnum,
  Min,
  Max,
  Matches,
  ArrayMinSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AttendanceStatus } from '@prisma/client';

// ── Classrooms (class + section) ────────────────────────────────────

export class CreateClassroomDto {
  @ApiProperty() @IsUUID() academicYearId: string;
  @ApiProperty() @IsUUID() gradeLevelId: string;
  @ApiProperty({ example: 'A' }) @IsString() @IsNotEmpty() section: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomNumber?: string;
  @ApiPropertyOptional({ default: 30 }) @IsOptional() @IsInt() @Min(1) @Max(200) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsUUID() hometeacherId?: string;
}

export class UpdateClassroomDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @IsNotEmpty() section?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(200) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsUUID() hometeacherId?: string;
}

// ── Enrollment ──────────────────────────────────────────────────────

export class EnrollStudentDto {
  @ApiProperty({ description: 'StudentProfile UUID' }) @IsUUID() studentProfileId: string;
  @ApiProperty({ description: 'Classroom (section) UUID — determines the academic year' })
  @IsUUID() classroomId: string;
}

export class MoveEnrollmentDto {
  @ApiProperty({ description: 'StudentProfile UUID' }) @IsUUID() studentProfileId: string;
  @ApiProperty({ description: 'Target classroom (section) UUID' }) @IsUUID() toClassroomId: string;
  @ApiProperty({ description: 'Why the student is moving', example: 'Section rebalance' })
  @IsString() @IsNotEmpty() reason: string;
}

// ── Timetable ───────────────────────────────────────────────────────

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateTimetableSlotDto {
  @ApiProperty() @IsUUID() classroomId: string;
  @ApiProperty() @IsUUID() subjectId: string;
  @ApiProperty({ description: 'TeacherProfile UUID' }) @IsUUID() teacherProfileId: string;
  @ApiProperty({ description: '0 = Sunday … 6 = Saturday', minimum: 0, maximum: 6 })
  @IsInt() @Min(0) @Max(6) dayOfWeek: number;
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) @Max(12) periodNumber: number;
  @ApiProperty({ example: '08:00' }) @IsString() @Matches(HHMM) startTime: string;
  @ApiProperty({ example: '08:45' }) @IsString() @Matches(HHMM) endTime: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomLabel?: string;
}

// ── Attendance ──────────────────────────────────────────────────────

export class AttendanceRecordDto {
  @ApiProperty({ description: 'Student User UUID' }) @IsUUID() studentId: string;
  @ApiProperty({ enum: AttendanceStatus }) @IsEnum(AttendanceStatus) status: AttendanceStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class MarkAttendanceDto {
  @ApiProperty() @IsUUID() classroomId: string;
  @ApiProperty({ example: '2026-12-08' }) @IsString() @IsNotEmpty() date: string;
  @ApiProperty({ description: 'Period number', minimum: 1 }) @IsInt() @Min(1) periodNumber: number;
  @ApiProperty({ type: [AttendanceRecordDto] })
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordDto)
  records: AttendanceRecordDto[];
}

export class MarkSectionAttendanceDto {
  @ApiProperty() @IsUUID() classroomId: string;
  @ApiProperty({ example: '2026-12-08' }) @IsString() @IsNotEmpty() date: string;
  @ApiProperty({ description: 'Period number', minimum: 1 }) @IsInt() @Min(1) periodNumber: number;
  @ApiProperty({ enum: AttendanceStatus, description: 'Status applied to every enrolled student' })
  @IsEnum(AttendanceStatus) status: AttendanceStatus;
}

// ── Pagination ──────────────────────────────────────────────────────

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize?: number;
}
