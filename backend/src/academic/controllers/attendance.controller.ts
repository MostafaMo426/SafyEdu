import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Request,
  HttpCode,
  HttpStatus,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemRole } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { AttendanceService } from '../services/attendance.service';
import {
  MarkAttendanceDto,
  MarkSectionAttendanceDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const ATTENDANCE_ROLES = [
  SystemRole.TEACHER,
  SystemRole.HEAD_OF_DEPARTMENT,
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
] as SystemRole[];

@ApiTags('Academic - Attendance')
@Controller({ path: 'academic/attendance', version: '1' })
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get()
  @Version('1')
  list(
    @Query()
    query: PaginationQueryDto & {
      classroomId?: string;
      studentId?: string;
      date?: string;
      periodNumber?: number;
    },
  ) {
    return this.attendance.list(query);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ATTENDANCE_ROLES)
  @Post('mark')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark attendance for a list of students — upsert, one transaction',
  })
  mark(@Body() dto: MarkAttendanceDto, @Request() req: any) {
    return this.attendance.mark(dto, req.user.sub);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ATTENDANCE_ROLES)
  @Post('mark-section')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Mark the whole section with one status — single transaction',
  })
  markSection(@Body() dto: MarkSectionAttendanceDto, @Request() req: any) {
    return this.attendance.markSection(dto, req.user.sub);
  }
}
