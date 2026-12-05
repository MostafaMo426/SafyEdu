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

/**
 * Request path for diagnostics only. Populated by the tenant path
 * middleware (runs before guards) so the fail-closed Prisma error can
 * name the offending route. Never carries query values.
 */
export const requestPathStorage = new AsyncLocalStorage<{ path: string }>();

export function currentRequestPath(): string | undefined {
  return requestPathStorage.getStore()?.path;
}

export function currentTenantStore(): TenantContextStore | undefined {
  return tenantStorage.getStore();
}

/**
 * Files allowed to bypass tenant scoping, matched against the call
 * stack. Pre-auth lookups (Passport strategies run in the guard phase,
 * before the interceptor establishes context), the auth module itself,
 * and WebSocket handlers (no ALS context exists on sockets) are the
 * only legitimate callers.
 */
const BYPASS_ALLOWLIST: RegExp[] = [
  /[\\/]auth[\\/]/i, // auth module: login / refresh / logout lookups
  /jwt-access\.strategy\.ts/i,
  /jwt-refresh\.strategy\.ts/i,
  /local\.strategy\.ts/i,
  /bus-tracking\.gateway\.ts/i, // WS: no AsyncLocalStorage context
  /tenant[\\/]tenant-scope\.spec\.ts/i,
];

const warnedBypassCallers = new Set<string>();

/**
 * Explicit exemption for queries that MUST run without tenant
 * filtering: pre-auth lookups (Passport strategies in the guard
 * phase, before the interceptor establishes context) and
 * WebSocket handlers (no ALS context at all).
 *
 * Callers must still apply their own scoping (e.g. an explicit
 * `tenantId` in the where clause) — this only prevents the
 * middleware from throwing "missing context".
 *
 * ANY NEW CALLER NEEDS A WRITTEN REASON: this is a deliberate
 * back door around tenant isolation. Calls from files outside
 * BYPASS_ALLOWLIST log a warning (once per caller) so unreviewed
 * usage is visible in the logs.
 */
export function runWithoutTenantScope<T>(fn: () => T): T {
  const stack = new Error().stack ?? '';
  if (!BYPASS_ALLOWLIST.some((re) => re.test(stack))) {
    const caller =
      stack.split('\n').find((l) => l.includes('tenant-context') === false) ??
      'unknown';
    const key = caller.trim();
    if (!warnedBypassCallers.has(key)) {
      warnedBypassCallers.add(key);
      console.warn(
        `[TenantIsolation] runWithoutTenantScope() invoked outside the ` +
          `allowlisted pre-auth/WS files. Caller: ${key.trim()}. ` +
          `Verify this lookup genuinely cannot run under tenant context.`,
      );
    }
  }
  return tenantStorage.run({ tenantId: null, bypass: true }, fn);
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
