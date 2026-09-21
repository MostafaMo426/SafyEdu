import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../common/redis/redis.module';
import { TicketService } from './services/ticket.service';
import { MessageService } from './services/message.service';
import { AnnouncementService } from './services/announcement.service';
import { SupportController } from './controllers/support.controller';
import { MessageController } from './controllers/message.controller';
import { AnnouncementController } from './controllers/announcement.controller';

/**
 * CommunicationModule — Phase 6: Administrative Ticket Center & Announcements
 * Replaces unstructured parent WhatsApp groups with department-routed tickets,
 * threaded messaging with automated state transitions, and one-way announcements
 * broadcast via Redis Pub/Sub.
 */
@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [SupportController, MessageController, AnnouncementController],
  providers: [TicketService, MessageService, AnnouncementService],
  exports: [TicketService, MessageService, AnnouncementService],
})
export class CommunicationModule {}
