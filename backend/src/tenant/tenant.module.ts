import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TenantService } from './tenant.service';
import { TenantController } from './tenant.controller';
import { TenantContextInterceptor } from './tenant-context.interceptor';

@Module({
  controllers: [TenantController],
  providers: [
    TenantService,
    // Global: binds JWT tenantId into AsyncLocalStorage per request.
    { provide: APP_INTERCEPTOR, useClass: TenantContextInterceptor },
  ],
  exports: [TenantService],
})
export class TenantModule {}
