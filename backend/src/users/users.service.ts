import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SystemRole, UserStatus, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { currentTenantStore } from '../tenant/tenant-context';
import {
  CreateUserDto,
  UpdateUserDto,
  ListUsersQueryDto,
} from './dto/user.dto';

const USER_INCLUDE = {
  roles: { include: { role: { select: { systemRole: true, name: true } } } },
  studentProfile: { select: { id: true, studentCode: true } },
  teacherProfile: { select: { id: true, teacherCode: true } },
  parentProfile: { select: { id: true } },
  busMatronProfile: { select: { id: true, badgeNumber: true } },
} as const;

/** Strip credentials before a user row leaves the service. */
function sanitize<T extends { passwordHash?: string }>(user: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _pw, ...rest } = user as any;
  return rest;
}

const PROFILE_REQUIRED: Partial<Record<SystemRole, string>> = {
  [SystemRole.STUDENT]: 'studentCode',
  [SystemRole.TEACHER]: 'teacherCode',
  [SystemRole.BUS_MATRON]: 'badgeNumber',
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  private requireTenantId(): string {
    const store = currentTenantStore();
    if (!store || store.bypass || !store.tenantId) {
      throw new ForbiddenException('Tenant context required');
    }
    return store.tenantId;
  }

  async list(query: ListUsersQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.UserWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.systemRole) {
      where.roles = { some: { role: { systemRole: query.systemRole } } };
    }
    if (query.search) {
      where.OR = [
        { email: { contains: query.search, mode: 'insensitive' } },
        { firstNameEn: { contains: query.search, mode: 'insensitive' } },
        { lastNameEn: { contains: query.search, mode: 'insensitive' } },
        { firstNameAr: { contains: query.search } },
        { lastNameAr: { contains: query.search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: USER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data: data.map(sanitize), total, page, pageSize };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: USER_INCLUDE,
    });
    if (!user) throw new NotFoundException('User not found');
    return sanitize(user);
  }

  /**
   * Creates the auth user, role assignment and profile extension in ONE
   * transaction — a failure anywhere leaves no partial user behind.
   */
  async create(dto: CreateUserDto) {
    const tenantId = this.requireTenantId();
    const requiredField = PROFILE_REQUIRED[dto.systemRole];
    if (requiredField && !(dto as any)[requiredField]) {
      throw new BadRequestException(
        `${requiredField} is required for role ${dto.systemRole}`,
      );
    }

    const role = await this.prisma.role.findUnique({
      where: { systemRole: dto.systemRole },
      select: { id: true },
    });
    if (!role) {
      throw new BadRequestException(`Unknown system role: ${dto.systemRole}`);
    }

    const passwordHash = await argon2.hash(dto.password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            tenantId,
            email: dto.email.toLowerCase(),
            phone: dto.phone,
            passwordHash,
            firstNameAr: dto.firstNameAr,
            lastNameAr: dto.lastNameAr,
            firstNameEn: dto.firstNameEn,
            lastNameEn: dto.lastNameEn,
            nationalId: dto.nationalId,
            dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
            gender: dto.gender,
            status: UserStatus.ACTIVE,
            emailVerifiedAt: new Date(), // admin-created accounts are pre-verified
          },
        });

        await tx.userRole.create({
          data: { userId: user.id, roleId: role.id, tenantId },
        });

        switch (dto.systemRole) {
          case SystemRole.STUDENT:
            await tx.studentProfile.create({
              data: {
                userId: user.id,
                tenantId,
                studentCode: dto.studentCode!,
              },
            });
            break;
          case SystemRole.TEACHER:
            await tx.teacherProfile.create({
              data: {
                userId: user.id,
                tenantId,
                teacherCode: dto.teacherCode!,
              },
            });
            break;
          case SystemRole.PARENT: {
            const parent = await tx.parentProfile.create({
              data: { userId: user.id, tenantId },
            });
            if (dto.linkStudentCode) {
              const student = await tx.studentProfile.findUnique({
                where: { studentCode: dto.linkStudentCode },
                select: { id: true },
              });
              if (!student) {
                throw new BadRequestException(
                  `No student found with code ${dto.linkStudentCode}`,
                );
              }
              await tx.parentStudentLink.create({
                data: {
                  parentProfileId: parent.id,
                  studentProfileId: student.id,
                  relationship: dto.relationship ?? 'Guardian',
                  isPrimary: true,
                },
              });
            }
            break;
          }
          case SystemRole.BUS_MATRON:
            await tx.busMatronProfile.create({
              data: {
                userId: user.id,
                tenantId,
                badgeNumber: dto.badgeNumber!,
              },
            });
            break;
          default:
            break; // roles without a profile extension
        }

        // Must read through tx — this.prisma cannot see the uncommitted row.
        const created = await tx.user.findUniqueOrThrow({
          where: { id: user.id },
          include: USER_INCLUDE,
        });
        return sanitize(created);
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('A user with this email/code already exists');
      }
      throw e;
    }
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id); // 404 guard + tenant scoping via middleware
    const data: Prisma.UserUpdateInput = {};
    for (const key of [
      'firstNameAr', 'lastNameAr', 'firstNameEn', 'lastNameEn',
      'phone', 'nationalId', 'gender', 'status',
    ] as const) {
      if (dto[key] !== undefined) (data as any)[key] = dto[key];
    }
    if (dto.dateOfBirth !== undefined) {
      data.dateOfBirth = dto.dateOfBirth ? new Date(dto.dateOfBirth) : null;
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data,
      include: USER_INCLUDE,
    });
    return sanitize(updated);
  }

  /** Deactivate: status INACTIVE + revoke every refresh token (rows kept). */
  async deactivate(id: string) {
    const user = await this.findOne(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: UserStatus.INACTIVE },
      include: USER_INCLUDE,
    });
    await this.authService.revokeAllUserSessions(user.id);
    return sanitize(updated);
  }
}
