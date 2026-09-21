import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { CreateTicketDto, TicketStatus, TicketCategory } from '../dto/communication.dto';
import { SystemRole } from '@prisma/client';

const STAFF_ROLES: string[] = [
  SystemRole.SUPERADMIN,
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
  SystemRole.HEAD_OF_DEPARTMENT,
  SystemRole.TEACHER,
  SystemRole.ACCOUNTANT,
  SystemRole.LIBRARIAN,
  SystemRole.RECEPTIONIST,
];

@Injectable()
export class TicketService {
  private readonly logger = new Logger(TicketService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Task 6.1 — Parent creates a support ticket.
   * Dynamically routes to the correct queue based on category and student's curriculum department.
   */
  async createTicket(userId: string, tenantId: string, dto: CreateTicketDto) {
    this.logger.log(
      `Creating ticket for user ${userId}, tenant ${tenantId}, category ${dto.category}`,
    );

    // ── 1. Resolve Target Queue ──────────────────────────────────────────
    let queue = await this.resolveTargetQueue(tenantId, dto.category, dto.studentId);

    // ── 2. Create Ticket in DB ───────────────────────────────────────────
    const ticket = await this.prisma.ticket.create({
      data: {
        tenantId,
        queueId: queue.id,
        raisedById: userId,
        studentId: dto.studentId || null,
        title: dto.subject,
        body: dto.description,
        status: TicketStatus.OPEN,
        priority: dto.priority || 'NORMAL',
        messages: {
          create: {
            senderId: userId,
            body: dto.description,
          },
        },
      },
      include: {
        queue: {
          include: {
            department: true,
          },
        },
        raisedBy: {
          select: {
            id: true,
            firstNameAr: true,
            lastNameAr: true,
            firstNameEn: true,
            lastNameEn: true,
            email: true,
          },
        },
        student: {
          select: {
            id: true,
            studentCode: true,
            user: {
              select: {
                firstNameAr: true,
                lastNameAr: true,
                firstNameEn: true,
                lastNameEn: true,
              },
            },
          },
        },
        messages: {
          include: {
            sender: {
              select: {
                id: true,
                firstNameAr: true,
                lastNameAr: true,
                firstNameEn: true,
                lastNameEn: true,
              },
            },
          },
        },
      },
    });

    // ── 3. Real-Time Redis Notification ───────────────────────────────────
    const eventPayload = {
      event: 'TICKET_CREATED',
      ticketId: ticket.id,
      queueId: queue.id,
      queueCategory: queue.category,
      departmentId: queue.departmentId,
      tenantId,
      title: ticket.title,
      raisedById: userId,
      createdAt: ticket.createdAt.toISOString(),
    };

    try {
      await this.redis.publish('support:ticket_events', JSON.stringify(eventPayload));
      await this.redis.publish('parent_notifications', JSON.stringify(eventPayload));
    } catch (err) {
      this.logger.warn(`Redis publish error on ticket create: ${(err as Error).message}`);
    }

    return ticket;
  }

  /**
   * Helper: Match or provision the appropriate TicketQueue.
   * If category is ACADEMIC and studentId is given, routes to that student's department queue.
   */
  private async resolveTargetQueue(
    tenantId: string,
    categoryRaw: string,
    studentId?: string,
  ) {
    const category = categoryRaw.toUpperCase();

    if (category === TicketCategory.ACADEMIC && studentId) {
      // Look up student's active enrollment to determine curriculum department
      const student = await this.prisma.studentProfile.findFirst({
        where: {
          OR: [{ id: studentId }, { userId: studentId }],
          tenantId,
        },
        include: {
          enrollments: {
            where: { withdrawnAt: null },
            include: {
              classroom: {
                include: {
                  gradeLevel: {
                    include: {
                      stage: {
                        include: {
                          department: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const activeEnrollment = student?.enrollments?.[0];
      const department = activeEnrollment?.classroom?.gradeLevel?.stage?.department;

      if (department) {
        // Find existing department-specific academic queue
        let deptQueue = await this.prisma.ticketQueue.findFirst({
          where: {
            tenantId,
            category: TicketCategory.ACADEMIC,
            departmentId: department.id,
          },
        });

        if (!deptQueue) {
          // Provision department academic queue
          deptQueue = await this.prisma.ticketQueue.create({
            data: {
              tenantId,
              departmentId: department.id,
              category: TicketCategory.ACADEMIC,
              nameEn: `${department.nameEn || department.type} Academic Queue`,
              nameAr: `طابور الدعم الأكاديمي - ${department.nameAr}`,
            },
          });
        }
        return deptQueue;
      }
    }

    // Default queue routing by category
    let standardQueue = await this.prisma.ticketQueue.findFirst({
      where: {
        tenantId,
        category,
        departmentId: null,
      },
    });

    if (!standardQueue) {
      // Auto-provision standard category queue
      const queueNames: Record<string, { ar: string; en: string }> = {
        ACADEMIC: { ar: 'الدعم الأكاديمي العام', en: 'General Academic Support' },
        TRANSPORT: { ar: 'إدارة النقل والمواصلات', en: 'Transport & Fleet Support' },
        FINANCE: { ar: 'إدارة الحسابات والمصروفات', en: 'Finance & Tuition Support' },
        CLINIC: { ar: 'العيادة والرعاية الصحية', en: 'Health & Clinic Support' },
        GENERAL: { ar: 'خدمة العملاء والاستقبال', en: 'General Customer Support' },
      };

      const names = queueNames[category] || {
        ar: `طابور ${category}`,
        en: `${category} Queue`,
      };

      standardQueue = await this.prisma.ticketQueue.create({
        data: {
          tenantId,
          category,
          nameAr: names.ar,
          nameEn: names.en,
        },
      });
    }

    return standardQueue;
  }

  /**
   * Task 6.1 — Staff/Teachers/Admins query tickets in their assigned queue/department.
   */
  async getQueueTickets(
    requestingUser: { id: string; roles: string[]; tenantId?: string },
    tenantId: string,
    query?: { queueId?: string; status?: string; departmentId?: string },
  ) {
    const isStaff = requestingUser.roles.some((r) => STAFF_ROLES.includes(r));
    if (!isStaff) {
      throw new ForbiddenException('Only authorized staff can access support queues');
    }

    const isFullAdmin = requestingUser.roles.some((r) =>
      ([
        SystemRole.SUPERADMIN,
        SystemRole.SCHOOL_ADMIN,
        SystemRole.VICE_PRINCIPAL,
      ] as string[]).includes(r),
    );

    const whereClause: any = {
      tenantId,
    };

    if (query?.status) {
      whereClause.status = query.status;
    }
    if (query?.queueId) {
      whereClause.queueId = query.queueId;
    }

    if (!isFullAdmin) {
      // Staff (Teacher/HOD) is restricted to their assigned department or tickets assigned to them
      const userRolesWithDept = await this.prisma.userRole.findMany({
        where: {
          userId: requestingUser.id,
          tenantId,
          departmentId: { not: null },
        },
        select: { departmentId: true },
      });
      const deptIds = userRolesWithDept
        .map((ur) => ur.departmentId)
        .filter(Boolean) as string[];

      if (deptIds.length > 0) {
        whereClause.OR = [
          { assignedToId: requestingUser.id },
          { queue: { departmentId: { in: deptIds } } },
        ];
      } else {
        whereClause.assignedToId = requestingUser.id;
      }
    } else if (query?.departmentId) {
      whereClause.queue = { departmentId: query.departmentId };
    }

    return this.prisma.ticket.findMany({
      where: whereClause,
      include: {
        queue: {
          include: {
            department: true,
          },
        },
        raisedBy: {
          select: {
            id: true,
            firstNameAr: true,
            lastNameAr: true,
            firstNameEn: true,
            lastNameEn: true,
            email: true,
          },
        },
        student: {
          select: {
            id: true,
            studentCode: true,
          },
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  /**
   * Get single ticket by ID with security boundary check.
   */
  async getTicketById(
    ticketId: string,
    requestingUser: { id: string; roles: string[]; tenantId?: string },
    tenantId: string,
  ) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, tenantId },
      include: {
        queue: {
          include: {
            department: true,
          },
        },
        raisedBy: {
          select: {
            id: true,
            firstNameAr: true,
            lastNameAr: true,
            firstNameEn: true,
            lastNameEn: true,
            email: true,
          },
        },
        student: {
          select: {
            id: true,
            studentCode: true,
          },
        },
        messages: {
          include: {
            sender: {
              select: {
                id: true,
                firstNameAr: true,
                lastNameAr: true,
                firstNameEn: true,
                lastNameEn: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const isStaff = requestingUser.roles.some((r) => STAFF_ROLES.includes(r));
    if (!isStaff && ticket.raisedById !== requestingUser.id) {
      throw new ForbiddenException('You can only access tickets you raised');
    }

    return ticket;
  }

  /**
   * Task 6.2 — Close/resolve a ticket (Admin/Staff only).
   */
  async resolveTicket(
    ticketId: string,
    requestingUser: { id: string; roles: string[]; tenantId?: string },
    tenantId: string,
    notes?: string,
  ) {
    const isStaff = requestingUser.roles.some((r) => STAFF_ROLES.includes(r));
    if (!isStaff) {
      throw new ForbiddenException('Only staff can resolve tickets');
    }

    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, tenantId },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    const updated = await this.prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: TicketStatus.RESOLVED,
        resolvedAt: new Date(),
        ...(notes
          ? {
              messages: {
                create: {
                  senderId: requestingUser.id,
                  body: `[RESOLVED]: ${notes}`,
                },
              },
            }
          : {}),
      },
      include: {
        queue: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    try {
      await this.redis.publish(
        'support:ticket_events',
        JSON.stringify({
          event: 'TICKET_RESOLVED',
          ticketId,
          resolvedById: requestingUser.id,
          resolvedAt: updated.resolvedAt?.toISOString(),
        }),
      );
    } catch (err) {
      this.logger.warn(`Redis publish error on ticket resolve: ${(err as Error).message}`);
    }

    return updated;
  }
}
