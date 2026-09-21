import {
  Controller,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Version,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MessageService } from '../services/message.service';
import { AddMessageDto } from '../dto/communication.dto';

@ApiTags('Communication — Threaded Support Messaging')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'support', version: '1' })
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  /**
   * Task 6.2 — POST /api/v1/support/ticket/:ticketId/message
   * Threaded reply with automatic status transition:
   * - Admin/Staff reply -> WAITING_ON_PARENT
   * - Parent reply -> OPEN
   */
  @Post('ticket/:ticketId/message')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Add a message/reply to a ticket thread',
    description:
      'Appends a message to the ticket. Automatically sets status to WAITING_ON_PARENT when admin replies, and back to OPEN when parent replies.',
  })
  @ApiResponse({ status: 201, description: 'Reply added and ticket status updated' })
  @ApiResponse({ status: 403, description: 'Forbidden (parent trying to reply to another parent’s ticket)' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  async addReply(
    @Param('ticketId') ticketId: string,
    @Body() dto: AddMessageDto,
    @Request() req: any,
  ) {
    const requestingUser = {
      id: req.user?.sub || req.user?.id,
      roles: req.user?.roles || [],
      tenantId: req.user?.tenantId || req.headers?.['x-tenant-id'],
    };
    const tenantId = requestingUser.tenantId;

    if (!tenantId) {
      throw new BadRequestException('Tenant ID context is required');
    }

    return this.messageService.addReply(
      ticketId,
      requestingUser,
      tenantId,
      dto,
    );
  }
}
