import {
  Controller,
  Post,
  Get,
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
import { TimetableService } from '../services/timetable.service';
import {
  CreateTimetableSlotDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const TIMETABLE_WRITERS = [
  SystemRole.HEAD_OF_DEPARTMENT,
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
] as SystemRole[];

@ApiTags('Academic - Timetable')
@Controller({ path: 'academic/timetable', version: '1' })
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @Get()
  @Version('1')
  list(
    @Query()
    query: PaginationQueryDto & {
      classroomId?: string;
      teacherProfileId?: string;
      dayOfWeek?: number;
    },
  ) {
    return this.timetable.list(query);
  }

  @ApiBearerAuth('access-token')
  @Roles(...TIMETABLE_WRITERS)
  @Post()
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Add a timetable period — rejects section & teacher overlaps',
  })
  create(@Body() dto: CreateTimetableSlotDto) {
    return this.timetable.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(...TIMETABLE_WRITERS)
  @Delete(':id')
  @Version('1')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.timetable.remove(id);
  }
}
