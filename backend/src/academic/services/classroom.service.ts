import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateClassroomDto,
  UpdateClassroomDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const CLASSROOM_INCLUDE = {
  academicYear: { select: { id: true, label: true } },
  gradeLevel: { select: { id: true, nameEn: true, nameAr: true } },
  hometeacher: { select: { id: true, firstNameEn: true, lastNameEn: true } },
  _count: { select: { enrollments: true } },
} as const;

@Injectable()
export class ClassroomService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClassroomDto) {
    // academicYear + gradeLevel are tenant-scoped — a foreign id 404s here.
    const [year, grade] = await Promise.all([
      this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } }),
      this.prisma.gradeLevel.findUnique({ where: { id: dto.gradeLevelId } }),
    ]);
    if (!year) throw new NotFoundException('Academic year not found');
    if (!grade) throw new NotFoundException('Grade level not found');

    try {
      return await this.prisma.classroom.create({
        data: {
          tenantId: year.tenantId,
          academicYearId: dto.academicYearId,
          gradeLevelId: dto.gradeLevelId,
          section: dto.section,
          roomNumber: dto.roomNumber,
          capacity: dto.capacity ?? 30,
          hometeacherId: dto.hometeacherId,
        },
        include: CLASSROOM_INCLUDE,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(
          `Section ${dto.section} already exists for this grade and year`,
        );
      }
      throw e;
    }
  }

  async list(query: PaginationQueryDto & { academicYearId?: string; gradeLevelId?: string }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: any = {};
    if (query.academicYearId) where.academicYearId = query.academicYearId;
    if (query.gradeLevelId) where.gradeLevelId = query.gradeLevelId;

    const [data, total] = await Promise.all([
      this.prisma.classroom.findMany({
        where,
        include: CLASSROOM_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.classroom.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async findOne(id: string) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id },
      include: {
        ...CLASSROOM_INCLUDE,
        timetableSlots: {
          select: {
            id: true, dayOfWeek: true, periodNumber: true,
            startTime: true, endTime: true, roomLabel: true,
            subject: { select: { id: true, nameEn: true, nameAr: true, code: true } },
            teacherProfile: { select: { id: true, userId: true } },
          },
        },
      },
    });
    if (!classroom) throw new NotFoundException('Classroom not found');
    return classroom;
  }

  async update(id: string, dto: UpdateClassroomDto) {
    await this.findOne(id);
    try {
      return await this.prisma.classroom.update({
        where: { id },
        data: dto,
        include: CLASSROOM_INCLUDE,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Section name conflicts with an existing classroom');
      }
      throw e;
    }
  }

  async remove(id: string) {
    const classroom = await this.findOne(id);
    const active = classroom._count.enrollments;
    if (active > 0) {
      throw new ConflictException(
        `Cannot delete a classroom with ${active} enrollment(s) — withdraw them first`,
      );
    }
    await this.prisma.classroom.delete({ where: { id } });
    return { deleted: true, id };
  }
}
