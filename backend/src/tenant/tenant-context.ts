import { AsyncLocalStorage } from 'async_hooks';
import { SystemRole } from '@prisma/client';

/**
 * Request-scoped tenant context.
 *
 * Populated per-request by TenantContextInterceptor from the
 * authenticated JWT payload (req.user.tenantId). AsyncLocalStorage
 * guarantees concurrent requests can never observe each other's
 * tenant — there is deliberately no module-level mutable state.
 *
 * `bypass` is true when tenant filtering must NOT be applied:
 *  - unauthenticated / @Public() routes (login, refresh, webhooks)
 *  - queries issued before the interceptor runs (Passport strategies)
 *  - SUPERADMIN, who is a platform-level role with tenantId = null
 */
export interface TenantContextStore {
  tenantId: string | null;
  bypass: boolean;
}

export const tenantStorage = new AsyncLocalStorage<TenantContextStore>();

export function currentTenantStore(): TenantContextStore | undefined {
  return tenantStorage.getStore();
}

/**
 * Builds the store for a request from the Passport-attached user.
 * `user` is the JwtPayload produced by JwtAccessStrategy.
 */
export function buildTenantStore(user: any): TenantContextStore {
  if (!user) {
    // Public route or pre-auth guard lookup — never tenant-filter.
    return { tenantId: null, bypass: true };
  }
  const roles: string[] = Array.isArray(user.roles) ? user.roles : [];
  if (roles.includes(SystemRole.SUPERADMIN)) {
    return { tenantId: user.tenantId ?? null, bypass: true };
  }
  return { tenantId: user.tenantId ?? null, bypass: false };
}
