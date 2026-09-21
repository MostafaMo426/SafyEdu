import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CreateAnnouncementDto, AnnouncementTargetType } from '../dto/communication.dto';
import { SystemRole } from '@prisma/client';

@Injectable()
export class AnnouncementService {
  private readonly logger = new Logger(AnnouncementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Task 6.3 — School Admin or Superadmin broadcasts one-way announcement.
   * Persists to PostgreSQL and emits push notification via Redis Pub/Sub.
   */
  async createAnnouncement(
    authorId: string,
    authorRoles: string[],
    tenantId: string,
    dto: CreateAnnouncementDto,
  ) {
    // ── 1. Role Authorization Check (SCHOOL_ADMIN or SUPERADMIN only) ──
    const isAuthorized = authorRoles.some((r) =>
      ([SystemRole.SUPERADMIN, SystemRole.SCHOOL_ADMIN] as string[]).includes(r),
    );
    if (!isAuthorized) {
      throw new ForbiddenException(
        'Only School Administrators or Superadmins can broadcast announcements',
      );
    }

    // ── 2. Validate Target Audience Entity ─────────────────────────────
    let targetRoom: string;

    switch (dto.targetType) {
      case AnnouncementTargetType.DEPARTMENT_SPECIFIC: {
        if (!dto.departmentId) {
          throw new BadRequestException(
            'departmentId is required for department_specific announcements',
          );
        }
        const dept = await this.prisma.department.findFirst({
          where: { id: dto.departmentId, tenantId },
        });
        if (!dept) {
          throw new NotFoundException(
            `Department ${dto.departmentId} not found in this school`,
          );
        }
        targetRoom = `dept:${dto.departmentId}`;
        break;
      }

      case AnnouncementTargetType.BUS_ROUTE_SPECIFIC: {
        if (!dto.busRouteId) {
          throw new BadRequestException(
            'busRouteId is required for bus_route_specific announcements',
          );
        }
        const route = await this.prisma.busRoute.findFirst({
          where: { id: dto.busRouteId, tenantId },
        });
        if (!route) {
          throw new NotFoundException(
            `Bus route ${dto.busRouteId} not found in this school`,
          );
        }
        targetRoom = `bus_route_${dto.busRouteId}`;
        break;
      }

      case AnnouncementTargetType.SCHOOL_WIDE:
      default: {
        targetRoom = `school:${tenantId}`;
        break;
      }
    }

    // ── 3. Persist Announcement in PostgreSQL ──────────────────────────
    const announcement = await this.prisma.announcement.create({
      data: {
        tenantId,
        authorId,
        titleAr: dto.titleAr,
        titleEn: dto.titleEn || null,
        bodyAr: dto.bodyAr,
        bodyEn: dto.bodyEn || null,
        targetType: dto.targetType,
        departmentId:
          dto.targetType === AnnouncementTargetType.DEPARTMENT_SPECIFIC
            ? dto.departmentId
            : null,
        busRouteId:
          dto.targetType === AnnouncementTargetType.BUS_ROUTE_SPECIFIC
            ? dto.busRouteId
            : null,
        targetRoles: dto.targetRoles || [],
        attachmentUrl: dto.attachmentUrl || null,
        publishedAt: new Date(),
      },
      include: {
        author: {
          select: {
            id: true,
            firstNameAr: true,
            lastNameAr: true,
            firstNameEn: true,
            lastNameEn: true,
          },
        },
        department: {
          select: {
            id: true,
            nameAr: true,
            nameEn: true,
            type: true,
          },
        },
        busRoute: {
          select: {
            id: true,
            name: true,
            vehiclePlate: true,
          },
        },
      },
    });

    // ── 4. Dispatch Push Notification via Redis Pub/Sub ────────────────
    const notificationPayload = {
      event: 'ANNOUNCEMENT_BROADCAST',
      announcementId: announcement.id,
      tenantId,
      authorId,
      titleAr: announcement.titleAr,
      titleEn: announcement.titleEn,
      bodyAr: announcement.bodyAr,
      bodyEn: announcement.bodyEn,
      targetType: announcement.targetType,
      targetId:
        announcement.departmentId || announcement.busRouteId || tenantId,
      targetRoom,
      publishedAt: announcement.publishedAt?.toISOString(),
    };

    const serializedPayload = JSON.stringify(notificationPayload);

    try {
      // 1. Broadcast to global announcements channel
      await this.redis.publish('announcements', serializedPayload);

      // 2. Broadcast to parent mobile notification feed
      await this.redis.publish('parent_notifications', serializedPayload);

      // 3. Broadcast to target WebSocket room channel
      await this.redis.publish(`room:${targetRoom}`, serializedPayload);

      this.logger.log(
        `Dispatched announcement ${announcement.id} to Redis room "${targetRoom}"`,
      );
    } catch (err) {
      this.logger.warn(`Redis publish error on announcement: ${(err as Error).message}`);
    }

    return {
      ...announcement,
      targetRoom,
    };
  }

  /**
   * Retrieve list of announcements for a tenant.
   */
  async getAnnouncements(
    tenantId: string,
    filter?: {
      targetType?: string;
      departmentId?: string;
      busRouteId?: string;
    },
  ) {
    const where: any = { tenantId };

    if (filter?.targetType) {
      where.targetType = filter.targetType;
    }
    if (filter?.departmentId) {
      where.departmentId = filter.departmentId;
    }
    if (filter?.busRouteId) {
      where.busRouteId = filter.busRouteId;
    }

    return this.prisma.announcement.findMany({
      where,
      include: {
        author: {
          select: {
            id: true,
            firstNameAr: true,
            lastNameAr: true,
            firstNameEn: true,
            lastNameEn: true,
          },
        },
        department: true,
        busRoute: true,
      },
      orderBy: { publishedAt: 'desc' },
    });
  }
}
