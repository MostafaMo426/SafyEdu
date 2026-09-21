import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsEnum,
  IsArray,
} from 'class-validator';
import { SystemRole } from '@prisma/client';

export enum TicketCategory {
  ACADEMIC = 'ACADEMIC',
  TRANSPORT = 'TRANSPORT',
  FINANCE = 'FINANCE',
  CLINIC = 'CLINIC',
  GENERAL = 'GENERAL',
}

export enum TicketPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  WAITING_ON_PARENT = 'WAITING_ON_PARENT',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum AnnouncementTargetType {
  SCHOOL_WIDE = 'school_wide',
  DEPARTMENT_SPECIFIC = 'department_specific',
  BUS_ROUTE_SPECIFIC = 'bus_route_specific',
}

export class CreateTicketDto {
  @ApiProperty({
    description: 'Short subject or title of the support ticket',
    example: 'Discrepancy in Biology Term 1 Mark',
  })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({
    description: 'Detailed description of the issue or inquiry',
    example: 'The student sat for Cambridge Component 2 and score was not recorded on the portal.',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'Support category (ACADEMIC, TRANSPORT, FINANCE, CLINIC, GENERAL)',
    example: 'ACADEMIC',
  })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiPropertyOptional({
    description: 'Student UUID context (used to route ACADEMIC tickets to the student’s department queue)',
    example: 'c1b07384-d113-40a2-97b7-5f6e61234567',
  })
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @ApiPropertyOptional({
    description: 'Priority level (LOW, NORMAL, HIGH, URGENT)',
    default: 'NORMAL',
    enum: TicketPriority,
  })
  @IsOptional()
  @IsString()
  priority?: string;
}

export class AddMessageDto {
  @ApiProperty({
    description: 'Message reply body text',
    example: 'We checked the exam sheet and confirmed the revised grade.',
  })
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiPropertyOptional({
    description: 'Optional attachment URL or document reference',
    example: 'https://cdn.safyedu.com/docs/proof.pdf',
  })
  @IsOptional()
  @IsString()
  attachmentUrl?: string;
}

export class ResolveTicketDto {
  @ApiPropertyOptional({
    description: 'Optional resolution summary or closing remarks',
    example: 'Issue resolved with parent via phone follow-up.',
  })
  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}

export class CreateAnnouncementDto {
  @ApiProperty({
    description: 'Arabic announcement headline',
    example: 'تأخر حافلة رقم ٤ التجمع الخامس',
  })
  @IsString()
  @IsNotEmpty()
  titleAr: string;

  @ApiPropertyOptional({
    description: 'English announcement headline',
    example: 'Bus 4 (New Cairo) Delayed',
  })
  @IsOptional()
  @IsString()
  titleEn?: string;

  @ApiProperty({
    description: 'Arabic body text',
    example: 'نحيطكم علماً بوجود عطل طارئ بالحافلة وجاري توجيه حافلة بديلة وسوف تصل خلال ٢٠ دقيقة.',
  })
  @IsString()
  @IsNotEmpty()
  bodyAr: string;

  @ApiPropertyOptional({
    description: 'English body text',
    example: 'Please note Bus 4 is delayed due to unexpected traffic and will arrive in approx. 20 minutes.',
  })
  @IsOptional()
  @IsString()
  bodyEn?: string;

  @ApiProperty({
    description: 'Target broadcast audience: school_wide, department_specific, or bus_route_specific',
    example: 'department_specific',
    enum: AnnouncementTargetType,
  })
  @IsString()
  @IsNotEmpty()
  targetType: 'school_wide' | 'department_specific' | 'bus_route_specific';

  @ApiPropertyOptional({
    description: 'Department UUID if targetType is department_specific',
    example: '11111111-1111-1111-1111-111111111111',
  })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({
    description: 'Bus Route UUID if targetType is bus_route_specific',
    example: '22222222-2222-2222-2222-222222222222',
  })
  @IsOptional()
  @IsUUID()
  busRouteId?: string;

  @ApiPropertyOptional({
    description: 'Optional filter by user roles',
    enum: SystemRole,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  targetRoles?: SystemRole[];

  @ApiPropertyOptional({
    description: 'Optional attachment URL',
  })
  @IsOptional()
  @IsString()
  attachmentUrl?: string;
}
