import {
  Controller,
  Post,
  Body,
  Query,
  Req,
  HttpCode,
  HttpStatus,
  Version,
  BadRequestException,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { SystemRole } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import { StudentImportService } from '../services/student-import.service';

@ApiTags('Academic - Student Import')
@ApiBearerAuth('access-token')
@Controller({ path: 'academic/students', version: '1' })
export class StudentImportController {
  constructor(private readonly importer: StudentImportService) {}

  /**
   * POST /api/v1/academic/students/import?academicYearId=<uuid>&dryRun=true
   * Multipart CSV upload. Every row is validated before anything is
   * written; the import itself is a single transaction.
   *
   * Required columns: email,password,firstNameEn,lastNameEn,firstNameAr,
   * lastNameAr,studentCode,section. Optional: dateOfBirth,gradeLevel.
   */
  @Roles(SystemRole.SCHOOL_ADMIN, SystemRole.VICE_PRINCIPAL)
  @Post('import')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Bulk-import students from CSV (all-or-nothing, dry-run supported)',
  })
  async importCsv(
    @Req() req: any,
    @Query('academicYearId') academicYearId: string,
    @Query('dryRun') dryRun?: string,
  ) {
    if (!academicYearId) {
      throw new BadRequestException('academicYearId query param is required');
    }
    if (req.isMultipart !== true && !(req.headers['content-type'] ?? '').includes('multipart/form-data')) {
      throw new BadRequestException('Request must be multipart/form-data');
    }

    // @fastify/multipart: stream the file part — the file is never fully
    // buffered; csvRecords keeps only the unconsumed tail (5MB hard cap).
    let fileStream: AsyncIterable<Buffer> | null = null;
    for await (const part of (req as any).parts()) {
      if (part.type === 'file' && part.fieldname === 'file') {
        fileStream = (async function* () {
          for await (const chunk of part.file) yield chunk as Buffer;
        })();
        break;
      }
    }
    if (!fileStream) {
      throw new BadRequestException('Missing file part named "file"');
    }

    return this.importer.importCsv(fileStream, academicYearId, dryRun === 'true');
  }
}
