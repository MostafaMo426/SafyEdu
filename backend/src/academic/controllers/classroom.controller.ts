import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Version,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SystemRole } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ClassroomService } from '../services/classroom.service';
import { EnrollmentService } from '../services/enrollment.service';
import {
  CreateClassroomDto,
  UpdateClassroomDto,
  EnrollStudentDto,
  MoveEnrollmentDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const ACADEMIC_ADMIN = [
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
] as SystemRole[];

@ApiTags('Academic - Classrooms & Enrollment')
@Controller({ path: 'academic', version: '1' })
export class ClassroomController {
  constructor(
    private readonly classrooms: ClassroomService,
    private readonly enrollments: EnrollmentService,
  ) {}

  // ── Classrooms (class + section) ────────────────────────────────

  @Get('classrooms')
  @Version('1')
  list(
    @Query() query: PaginationQueryDto & { academicYearId?: string; gradeLevelId?: string },
  ) {
    return this.classrooms.list(query);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ACADEMIC_ADMIN)
  @Post('classrooms')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateClassroomDto) {
    return this.classrooms.create(dto);
  }

  @Get('classrooms/:id')
  @Version('1')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.classrooms.findOne(id);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ACADEMIC_ADMIN)
  @Patch('classrooms/:id')
  @Version('1')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClassroomDto,
  ) {
    return this.classrooms.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ACADEMIC_ADMIN)
  @Delete('classrooms/:id')
  @Version('1')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.classrooms.remove(id);
  }

  // ── Enrollment ──────────────────────────────────────────────────

  @Get('classrooms/:id/enrollments')
  @Version('1')
  listByClassroom(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.enrollments.listByClassroom(id, query);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ACADEMIC_ADMIN)
  @Post('enrollments')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enroll a student into a section for the academic year' })
  enroll(@Body() dto: EnrollStudentDto) {
    return this.enrollments.enroll(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(...ACADEMIC_ADMIN)
  @Post('enrollments/move')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Move a student between sections — closes old row, opens new one',
  })
  move(@Body() dto: MoveEnrollmentDto) {
    return this.enrollments.move(dto);
  }

  @Get('enrollments/student/:studentProfileId')
  @Version('1')
  listByStudent(
    @Param('studentProfileId', ParseUUIDPipe) studentProfileId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.enrollments.listByStudent(studentProfileId, query);
  }
}
