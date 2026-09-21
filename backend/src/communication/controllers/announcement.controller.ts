import {
  Controller,
  Post,
  Get,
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
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { SystemRole } from '@prisma/client';
import { AnnouncementService } from '../services/announcement.service';
import { CreateAnnouncementDto } from '../dto/communication.dto';

@ApiTags('Communication — One-Way Announcements')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller({ path: 'announcements', version: '1' })
export class AnnouncementController {
  constructor(private readonly announcementService: AnnouncementService) {}

  /**
   * Task 6.3 — POST /api/v1/announcements
   * Broadcast one-way announcement to school_wide, department_specific, or bus_route_specific targets.
   * Restricted to SCHOOL_ADMIN or SUPERADMIN. Emits push payload via Redis Pub/Sub.
   */
  @Post()
  @Version('1')
  @Roles(SystemRole.SCHOOL_ADMIN, SystemRole.SUPERADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Broadcast one-way announcement (Admin Only)',
    description:
      'Creates a broadcast announcement and pushes real-time WebSocket notifications to the targeted room via Redis Pub/Sub.',
  })
  @ApiResponse({ status: 201, description: 'Announcement created and broadcast dispatched' })
  @ApiResponse({ status: 400, description: 'Invalid target parameters' })
  @ApiResponse({ status: 403, description: 'Forbidden (non-admin)' })
  async createAnnouncement(
    @Body() dto: CreateAnnouncementDto,
    @Request() req: any,
  ) {
    const authorId = req.user?.sub || req.user?.id;
    const authorRoles: string[] = req.user?.roles || [];
    const tenantId = req.user?.tenantId || req.headers?.['x-tenant-id'];

    if (!tenantId) {
      throw new BadRequestException('Tenant ID context is required');
    }

    return this.announcementService.createAnnouncement(
      authorId,
      authorRoles,
      tenantId,
      dto,
    );
  }

  /**
   * GET /api/v1/announcements
   * Fetch announcements for tenant with optional audience filters.
   */
  @Get()
  @Version('1')
  @ApiOperation({
    summary: 'Fetch school announcements',
    description: 'Returns published announcements scoped to the tenant with optional filters.',
  })
  @ApiQuery({ name: 'targetType', required: false })
  @ApiQuery({ name: 'departmentId', required: false })
  @ApiQuery({ name: 'busRouteId', required: false })
  async getAnnouncements(
    @Request() req: any,
    @Query('targetType') targetType?: string,
    @Query('departmentId') departmentId?: string,
    @Query('busRouteId') busRouteId?: string,
  ) {
    const tenantId = req.user?.tenantId || req.headers?.['x-tenant-id'];

    if (!tenantId) {
      throw new BadRequestException('Tenant ID context is required');
    }

    return this.announcementService.getAnnouncements(tenantId, {
      targetType,
      departmentId,
      busRouteId,
    });
  }
}
