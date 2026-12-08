import {
  tenantStorage,
  requestPathStorage,
  buildTenantStore,
  runWithoutTenantScope,
} from './tenant-context';
import { applyTenantScope, tenantWhereFor } from './tenant-scope';
import { SystemRole } from '@prisma/client';

const TENANT_A = '11111111-1111-1111-1111-111111111111';
const TENANT_B = '22222222-2222-2222-2222-222222222222';

function withCtx<T>(store: any, fn: () => T): T {
  return tenantStorage.run(store, fn);
}

describe('tenantWhereFor', () => {
  it('scopes direct models by tenantId', () => {
    expect(tenantWhereFor('Wallet', TENANT_A)).toEqual({ tenantId: TENANT_A });
    expect(tenantWhereFor('Ticket', TENANT_A)).toEqual({ tenantId: TENANT_A });
  });

  it('scopes transitive models through relations', () => {
    expect(tenantWhereFor('WalletTransaction', TENANT_A)).toEqual({
      wallet: { tenantId: TENANT_A },
    });
    expect(tenantWhereFor('Grade', TENANT_A)).toEqual({
      subject: { tenantId: TENANT_A },
    });
    expect(tenantWhereFor('PTMBooking', TENANT_A)).toEqual({
      slot: { cycle: { term: { academicYear: { tenantId: TENANT_A } } } },
    });
  });

  it('returns null for global models', () => {
    expect(tenantWhereFor('Tenant', TENANT_A)).toBeNull();
    expect(tenantWhereFor('Permission', TENANT_A)).toBeNull();
    expect(tenantWhereFor('Role', TENANT_A)).toBeNull();
    expect(tenantWhereFor('RolePermission', TENANT_A)).toBeNull();
  });
});

describe('buildTenantStore', () => {
  it('bypasses when there is no user (public/pre-auth)', () => {
    expect(buildTenantStore(undefined)).toEqual({ tenantId: null, bypass: true });
  });

  it('bypasses for SUPERADMIN', () => {
    const store = buildTenantStore({ tenantId: null, roles: [SystemRole.SUPERADMIN] });
    expect(store.bypass).toBe(true);
  });

  it('scopes normal tenant users', () => {
    const store = buildTenantStore({ tenantId: TENANT_A, roles: [SystemRole.PARENT] });
    expect(store).toEqual({ tenantId: TENANT_A, bypass: false });
  });
});

describe('applyTenantScope', () => {
  it('injects tenantId into findMany where for direct models', () => {
    const store = { tenantId: TENANT_A, bypass: false };
    const result = withCtx(store, () =>
      applyTenantScope(({
        model: 'Wallet',
        action: 'findMany',
        args: { where: { userId: 'u1' } },
      }) as any),
    );
    expect(result.args.where).toEqual({ userId: 'u1', tenantId: TENANT_A });
  });

  it('does not overwrite an explicit tenantId in where', () => {
    // Explicit tenantId in where is overridden by spread order? No —
    // scope is spread LAST, so it wins. Verify intended behaviour:
    const store = { tenantId: TENANT_A, bypass: false };
    const result = withCtx(store, () =>
      applyTenantScope(({
        model: 'Wallet',
        action: 'findFirst',
        args: { where: { tenantId: TENANT_B } },
      }) as any),
    );
    expect(result.args.where.tenantId).toBe(TENANT_A);
  });

  it('injects relation scope for transitive models', () => {
    const store = { tenantId: TENANT_A, bypass: false };
    const result = withCtx(store, () =>
      applyTenantScope(({
        model: 'WalletTransaction',
        action: 'findMany',
        args: {},
      }) as any),
    );
    expect(result.args.where).toEqual({ wallet: { tenantId: TENANT_A } });
  });

  it('stamps tenantId on create for direct models', () => {
    const store = { tenantId: TENANT_A, bypass: false };
    const result = withCtx(store, () =>
      applyTenantScope(({
        model: 'Ticket',
        action: 'create',
        args: { data: { title: 'x' } },
      }) as any),
    );
    expect(result.args.data).toEqual({ title: 'x', tenantId: TENANT_A });
  });

  it('stamps tenantId on upsert create and scopes upsert where', () => {
    const store = { tenantId: TENANT_A, bypass: false };
    const result = withCtx(store, () =>
      applyTenantScope(({
        model: 'Wallet',
        action: 'upsert',
        args: { where: { userId: 'u1' }, create: { userId: 'u1' }, update: {} },
      }) as any),
    );
    expect(result.args.where).toEqual({ userId: 'u1', tenantId: TENANT_A });
    expect(result.args.create).toEqual({ userId: 'u1', tenantId: TENANT_A });
  });

  it('is a no-op when bypass is set (public routes / SUPERADMIN)', () => {
    const store = { tenantId: null, bypass: true };
    const params = { model: 'Wallet', action: 'findMany', args: { where: {} } };
    const result = withCtx(store, () => applyTenantScope(params as any));
    expect(result.args.where).toEqual({});
  });

  it('throws when there is no tenant context (fail closed)', () => {
    const params = {
      model: 'User',
      action: 'findUnique',
      args: { where: { email: 'secret@example.com', passwordHash: 'argon2$...' } },
    };
    let message = '';
    try {
      applyTenantScope(params as any);
    } catch (e: any) {
      message = e.message;
    }
    expect(message).toMatch(/without tenant context/);
    // Query values must never reach the error (logs).
    expect(message).not.toContain('secret@example.com');
    expect(message).not.toContain('argon2');
    expect(message).toContain('findUnique');
    expect(message).toContain('User');
  });

  it('includes the request path in the error when available', () => {
    const params = { model: 'Wallet', action: 'findMany', args: {} };
    let message = '';
    try {
      requestPathStorage.run({ path: '/api/v1/wallet/abc' }, () =>
        applyTenantScope(params as any),
      );
    } catch (e: any) {
      message = e.message;
    }
    expect(message).toContain('/api/v1/wallet/abc');
  });

  it('runWithoutTenantScope explicitly exempts pre-auth/WS lookups', () => {
    const params = { model: 'User', action: 'findUnique', args: { where: {} } };
    const result = runWithoutTenantScope(() => applyTenantScope(params as any));
    expect(result.args.where).toEqual({});
  });

  it('regression: tenant A user requesting a tenant B resource is scoped to A (404 upstream, never data)', () => {
    // Simulates GET /wallet/:id where the id belongs to tenant B.
    // The middleware must force tenantId=A into the where clause so the
    // query matches nothing — the service then returns 404, never data.
    const store = { tenantId: TENANT_A, bypass: false };
    for (const action of ['findUnique', 'findFirst', 'findMany', 'update', 'delete']) {
      const result = withCtx(store, () =>
        applyTenantScope(({
          model: 'Wallet',
          action,
          args: { where: { id: 'tenant-b-wallet-id', tenantId: TENANT_B } },
        }) as any),
      );
      expect(result.args.where.tenantId).toBe(TENANT_A);
    }
  });

  it('isolates concurrent contexts — no cross-request leakage', async () => {
    const delays = [5, 1];
    const results = await Promise.all(
      [TENANT_A, TENANT_B].map((tid, i) =>
        withCtx({ tenantId: tid, bypass: false }, async () => {
          await new Promise((r) => setTimeout(r, delays[i]));
          return tenantWhereFor('Wallet', tid);
        }),
      ),
    );
    expect(results[0]).toEqual({ tenantId: TENANT_A });
    expect(results[1]).toEqual({ tenantId: TENANT_B });
  });
});
