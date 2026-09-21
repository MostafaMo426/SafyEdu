import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../common/redis/redis.service';
import { AddMessageDto, TicketStatus } from '../dto/communication.dto';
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
export class MessageService {
  private readonly logger = new Logger(MessageService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Task 6.2 — Threaded messaging with automatic state transition:
   * - Admin/Staff reply -> WAITING_ON_PARENT
   * - Parent reply -> OPEN (or IN_PROGRESS)
   */
  async addReply(
    ticketId: string,
    requestingUser: { id: string; roles: string[]; tenantId?: string },
    tenantId: string,
    dto: AddMessageDto,
  ) {
    // ── 1. Fetch Ticket & Validate Existence ────────────────────────────
    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, tenantId },
      include: {
        queue: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    // ── 2. Authorization Boundaries ────────────────────────────────────
    const isStaff = requestingUser.roles.some((r) => STAFF_ROLES.includes(r));
    const isOwner = ticket.raisedById === requestingUser.id;

    if (!isStaff && !isOwner) {
      throw new ForbiddenException('Parents can only reply to their own tickets');
    }

    // If ticket is already resolved/closed, staff can reopen, or parent reopening
    // ── 3. Calculate Automatic State Machine Transition ────────────────
    let newStatus: string;
    if (isStaff) {
      // Staff responded -> awaiting parent confirmation
      newStatus = TicketStatus.WAITING_ON_PARENT;
    } else {
      // Parent responded back -> reopen/set to OPEN for staff attention
      newStatus = TicketStatus.OPEN;
    }

    // ── 4. Atomic Transaction: Insert Message & Transition Ticket Status ──
    const [message, updatedTicket] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          ticketId,
          senderId: requestingUser.id,
          body: dto.body,
          attachmentUrl: dto.attachmentUrl || null,
        },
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
      }),
      this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
          status: newStatus,
          updatedAt: new Date(),
        },
      }),
    ]);

    // ── 5. Real-Time Redis Notification ──────────────────────────────────
    const eventPayload = {
      event: 'TICKET_MESSAGE_ADDED',
      ticketId,
      messageId: message.id,
      senderId: requestingUser.id,
      senderRole: isStaff ? 'STAFF' : 'PARENT',
      newStatus,
      body: dto.body,
      timestamp: new Date().toISOString(),
    };

    try {
      await this.redis.publish('support:ticket_events', JSON.stringify(eventPayload));
      await this.redis.publish('parent_notifications', JSON.stringify(eventPayload));
    } catch (err) {
      this.logger.warn(`Redis publish error on ticket reply: ${(err as Error).message}`);
    }

    return {
      message,
      ticket: updatedTicket,
    };
  }
}
