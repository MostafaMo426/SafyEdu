import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  Query,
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
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TicketService } from '../services/ticket.service';
import {
  CreateTicketDto,
  ResolveTicketDto,
} from '../dto/communication.dto';

@ApiTags('Communication — Administrative Ticket Center')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'support', version: '1' })
export class SupportController {
  constructor(private readonly ticketService: TicketService) {}

  /**
   * Task 6.1 — POST /api/v1/support/ticket
   * Parent creates a support ticket.
   * Dynamically routed to appropriate queue based on category and student curriculum department.
   */
  @Post('ticket')
  @Version('1')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new support ticket (Parent / Student)',
    description:
      'Creates a ticket and automatically routes it to the correct department or operational queue. Replaces unstructured WhatsApp groups.',
  })
  @ApiResponse({ status: 201, description: 'Ticket created and routed successfully' })
  async createTicket(@Body() dto: CreateTicketDto, @Request() req: any) {
    const userId = req.user?.sub || req.user?.id;
    const tenantId = req.user?.tenantId || req.headers?.['x-tenant-id'];

    if (!tenantId) {
      throw new BadRequestException('Tenant ID context is required');
    }

    return this.ticketService.createTicket(userId, tenantId, dto);
  }

  /**
   * Task 6.1 — GET /api/v1/support/queue
   * Admins and Teachers fetch tickets in their assigned role/department queues.
   */
  @Get('queue')
  @Version('1')
  @ApiOperation({
    summary: 'Fetch tickets in assigned queues (Staff / Teachers / Admins)',
    description:
      'Returns tickets matching the requester’s department and permissions. School admins see all queues; teachers/HODs see their assigned curriculum tracks.',
  })
  @ApiQuery({ name: 'status', required: false, enum: ['OPEN', 'IN_PROGRESS', 'WAITING_ON_PARENT', 'RESOLVED', 'CLOSED'] })
  @ApiQuery({ name: 'queueId', required: false })
  @ApiQuery({ name: 'departmentId', required: false })
  async getQueueTickets(
    @Request() req: any,
    @Query('status') status?: string,
    @Query('queueId') queueId?: string,
    @Query('departmentId') departmentId?: string,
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

    return this.ticketService.getQueueTickets(requestingUser, tenantId, {
      status,
      queueId,
      departmentId,
    });
  }

  /**
   * GET /api/v1/support/ticket/:ticketId
   * Fetch single ticket and complete message thread.
   */
  @Get('ticket/:ticketId')
  @Version('1')
  @ApiOperation({
    summary: 'Get ticket thread by ID',
    description: 'Returns ticket details and all replies in chronological order.',
  })
  @ApiResponse({ status: 200, description: 'Ticket found' })
  @ApiResponse({ status: 403, description: 'Forbidden (not ticket owner or authorized staff)' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  async getTicketById(@Param('ticketId') ticketId: string, @Request() req: any) {
    const requestingUser = {
      id: req.user?.sub || req.user?.id,
      roles: req.user?.roles || [],
      tenantId: req.user?.tenantId || req.headers?.['x-tenant-id'],
    };
    const tenantId = requestingUser.tenantId;

    if (!tenantId) {
      throw new BadRequestException('Tenant ID context is required');
    }

    return this.ticketService.getTicketById(ticketId, requestingUser, tenantId);
  }

  /**
   * Task 6.2 — PATCH /api/v1/support/ticket/:ticketId/resolve
   * Staff/Admin resolves the ticket and closes the conversation loop.
   */
  @Patch('ticket/:ticketId/resolve')
  @Version('1')
  @ApiOperation({
    summary: 'Resolve and close a support ticket (Admin / Staff)',
    description: 'Marks ticket as RESOLVED and records resolved timestamp.',
  })
  @ApiResponse({ status: 200, description: 'Ticket marked as RESOLVED' })
  async resolveTicket(
    @Param('ticketId') ticketId: string,
    @Body() dto: ResolveTicketDto,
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

    return this.ticketService.resolveTicket(
      ticketId,
      requestingUser,
      tenantId,
      dto.resolutionNotes,
    );
  }
}
