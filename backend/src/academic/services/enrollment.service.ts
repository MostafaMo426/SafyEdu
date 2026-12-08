import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  EnrollStudentDto,
  MoveEnrollmentDto,
  PaginationQueryDto,
} from '../dto/academic-core.dto';

const ENROLLMENT_INCLUDE = {
  studentProfile: {
    select: {
      id: true, studentCode: true, userId: true,
      user: { select: { firstNameEn: true, lastNameEn: true } },
    },
  },
  classroom: {
    select: {
      id: true, section: true, capacity: true,
      gradeLevel: { select: { nameEn: true } },
      academicYear: { select: { label: true } },
    },
  },
} as const;

@Injectable()
export class EnrollmentService {
  constructor(private readonly prisma: PrismaService) {}

  /** Active enrollments for a student+year must be unique — enforced
   *  inside a Serializable transaction so concurrent enrolls cannot
   *  both pass the check. */
  async enroll(dto: EnrollStudentDto) {
    const classroom = await this.prisma.classroom.findUnique({
      where: { id: dto.classroomId },
      select: { id: true, academicYearId: true, capacity: true },
    });
    if (!classroom) throw new NotFoundException('Classroom not found');

    const student = await this.prisma.studentProfile.findUnique({
      where: { id: dto.studentProfileId },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Student not found');

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const active = await tx.enrollment.findFirst({
              where: {
                studentProfileId: dto.studentProfileId,
                academicYearId: classroom.academicYearId,
                withdrawnAt: null,
              },
              select: { id: true },
            });
            if (active) {
              throw new ConflictException(
                'Student already has an active enrollment for this academic year',
              );
            }

            const headcount = await tx.enrollment.count({
              where: { classroomId: classroom.id, withdrawnAt: null },
            });
            if (headcount >= classroom.capacity) {
              throw new ConflictException(
                `Classroom is at capacity (${classroom.capacity})`,
              );
            }

            return tx.enrollment.create({
              data: {
                studentProfileId: dto.studentProfileId,
                classroomId: classroom.id,
                academicYearId: classroom.academicYearId,
              },
              include: ENROLLMENT_INCLUDE,
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (e: any) {
        // Partial unique index backstop: a second active enrollment for
        // the same student+year violates enrollments_one_active_per_student_year.
        if (e?.code === 'P2002') {
          throw new ConflictException(
            'Student already has an active enrollment for this academic year',
          );
        }
        if (e?.code === 'P2034' && attempt < 2) {
          await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
          continue;
        }
        throw e;
      }
    }
    throw new ConflictException('Enrollment conflict — please retry');
  }

  /** Moves a student to another section: closes the old row with a
   *  reason + timestamp and opens a new one, atomically. */
  async move(dto: MoveEnrollmentDto) {
    const target = await this.prisma.classroom.findUnique({
      where: { id: dto.toClassroomId },
      select: { id: true, academicYearId: true, capacity: true },
    });
    if (!target) throw new NotFoundException('Target classroom not found');

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const current = await tx.enrollment.findFirst({
              where: {
                studentProfileId: dto.studentProfileId,
                academicYearId: target.academicYearId,
                withdrawnAt: null,
              },
            });
            if (!current) {
              throw new NotFoundException(
                'No active enrollment found for this student and academic year',
              );
            }
            if (current.classroomId === target.id) {
              throw new ConflictException('Student is already in this section');
            }

            const headcount = await tx.enrollment.count({
              where: { classroomId: target.id, withdrawnAt: null },
            });
            if (headcount >= target.capacity) {
              throw new ConflictException(
                `Target classroom is at capacity (${target.capacity})`,
              );
            }

            await tx.enrollment.update({
              where: { id: current.id },
              data: {
                withdrawnAt: new Date(),
                closeReason: dto.reason,
              },
            });

            return tx.enrollment.create({
              data: {
                studentProfileId: dto.studentProfileId,
                classroomId: target.id,
                academicYearId: target.academicYearId,
              },
              include: ENROLLMENT_INCLUDE,
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );
      } catch (e: any) {
        if (e?.code === 'P2002') {
          throw new ConflictException(
            'Student already has an active enrollment for this academic year',
          );
        }
        if (e?.code === 'P2034' && attempt < 2) {
          await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
          continue;
        }
        throw e;
      }
    }
    throw new ConflictException('Section move conflict — please retry');
  }

  async listByClassroom(classroomId: string, query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = { classroomId };
    const [data, total] = await Promise.all([
      this.prisma.enrollment.findMany({
        where,
        include: ENROLLMENT_INCLUDE,
        orderBy: { enrolledAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.enrollment.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async listByStudent(studentProfileId: string, query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = { studentProfileId };
    const [data, total] = await Promise.all([
      this.prisma.enrollment.findMany({
        where,
        include: ENROLLMENT_INCLUDE,
        orderBy: { enrolledAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.enrollment.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }
}
