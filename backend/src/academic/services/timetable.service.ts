import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTimetableSlotDto, PaginationQueryDto } from '../dto/academic-core.dto';

const SLOT_INCLUDE = {
  subject: { select: { id: true, nameEn: true, nameAr: true, code: true } },
  teacherProfile: { select: { id: true, userId: true } },
  classroom: {
    select: {
      id: true, section: true,
      gradeLevel: { select: { nameEn: true } },
      academicYear: { select: { label: true } },
    },
  },
} as const;

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

@Injectable()
export class TimetableService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTimetableSlotDto) {
    if (toMinutes(dto.endTime) <= toMinutes(dto.startTime)) {
      throw new BadRequestException('endTime must be after startTime');
    }

    const classroom = await this.prisma.classroom.findUnique({
      where: { id: dto.classroomId },
      select: {
        id: true,
        gradeLevel: { select: { stage: { select: { departmentId: true } } } },
      },
    });
    if (!classroom) throw new NotFoundException('Classroom not found');
    const departmentId = classroom.gradeLevel?.stage?.departmentId;
    if (!departmentId) {
      throw new BadRequestException('Classroom is not linked to a department');
    }

    const [subject, teacher] = await Promise.all([
      this.prisma.subject.findUnique({ where: { id: dto.subjectId }, select: { id: true } }),
      this.prisma.teacherProfile.findUnique({
        where: { id: dto.teacherProfileId },
        select: { id: true },
      }),
    ]);
    if (!subject) throw new NotFoundException('Subject not found');
    if (!teacher) throw new NotFoundException('Teacher not found');

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            // Same-section overlap on that weekday.
            const sectionSlots = await tx.timetableSlot.findMany({
              where: {
                classroomId: dto.classroomId,
                dayOfWeek: dto.dayOfWeek,
              },
              select: { id: true, startTime: true, endTime: true },
            });
            const clash = sectionSlots.find((s) =>
              overlaps(
                toMinutes(dto.startTime), toMinutes(dto.endTime),
                toMinutes(s.startTime), toMinutes(s.endTime),
              ),
            );
            if (clash) {
              throw new ConflictException(
                `Overlaps existing period ${clash.startTime}-${clash.endTime} in this section`,
              );
            }

            // Same-teacher overlap on that weekday.
            const teacherSlots = await tx.timetableSlot.findMany({
              where: {
                teacherProfileId: dto.teacherProfileId,
                dayOfWeek: dto.dayOfWeek,
              },
              select: { id: true, startTime: true, endTime: true, classroomId: true },
            });
            const teacherClash = teacherSlots.find((s) =>
              overlaps(
                toMinutes(dto.startTime), toMinutes(dto.endTime),
                toMinutes(s.startTime), toMinutes(s.endTime),
              ),
            );
            if (teacherClash) {
              throw new ConflictException(
                'Teacher already has an overlapping period at that time',
              );
            }

            return tx.timetableSlot.create({
              data: {
                departmentId,
                classroomId: dto.classroomId,
                subjectId: dto.subjectId,
                teacherProfileId: dto.teacherProfileId,
                dayOfWeek: dto.dayOfWeek,
                periodNumber: dto.periodNumber,
                startTime: dto.startTime,
                endTime: dto.endTime,
                roomLabel: dto.roomLabel,
              },
              include: SLOT_INCLUDE,
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (e: any) {
        if (e?.code === 'P2034' && attempt < 2) {
          await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
          continue;
        }
        if (e?.code === 'P2002') {
          throw new ConflictException(
            'A slot with this period number already exists for the section/day',
          );
        }
        throw e;
      }
    }
    throw new ConflictException('Timetable conflict — please retry');
  }

  async list(
    query: PaginationQueryDto & {
      classroomId?: string;
      teacherProfileId?: string;
      dayOfWeek?: number;
    },
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: any = {};
    if (query.classroomId) where.classroomId = query.classroomId;
    if (query.teacherProfileId) where.teacherProfileId = query.teacherProfileId;
    if (query.dayOfWeek !== undefined) where.dayOfWeek = query.dayOfWeek;

    const [data, total] = await Promise.all([
      this.prisma.timetableSlot.findMany({
        where,
        include: SLOT_INCLUDE,
        orderBy: [{ dayOfWeek: 'asc' }, { periodNumber: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.timetableSlot.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async remove(id: string) {
    const slot = await this.prisma.timetableSlot.findUnique({ where: { id } });
    if (!slot) throw new NotFoundException('Timetable slot not found');
    await this.prisma.timetableSlot.delete({ where: { id } });
    return { deleted: true, id };
  }
}
