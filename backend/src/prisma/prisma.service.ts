import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { applyTenantScope } from '../tenant/tenant-scope';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
    });

    // Tenant isolation middleware: injects the request-scoped tenantId
    // (from AsyncLocalStorage, populated by TenantContextInterceptor)
    // into every model query. No-op outside a tenant context
    // (public routes, SUPERADMIN, pre-auth guard lookups).
    // NOTE: $use middleware does not apply to $queryRaw/$executeRaw —
    // the codebase currently contains no raw queries; any added later
    // must be tenant-scoped manually.
    this.$use(async (params, next) => {
      return next(applyTenantScope(params));
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Prisma connected to PostgreSQL');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Prisma disconnected');
  }

  /**
   * Utility to exclude sensitive fields from a Prisma result object.
   * Usage: prisma.exclude(user, ['passwordHash'])
   */
  exclude<T, Key extends keyof T>(model: T, keys: Key[]): Omit<T, Key> {
    const result = Object.assign({}, model);
    for (const key of keys) {
      delete result[key];
    }
    return result;
  }
}
