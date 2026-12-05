import { WsException } from '@nestjs/websockets';
import { SystemRole } from '@prisma/client';
import { BusTrackingGateway } from './bus-tracking.gateway';

const TENANT_A = '11111111-1111-1111-1111-111111111111';
const TENANT_B = '22222222-2222-2222-2222-222222222222';
const ROUTE_ID = '33333333-3333-3333-3333-333333333333';

function makeGateway(prismaMock: any) {
  return new BusTrackingGateway(
    {} as any, // jwtService
    {} as any, // config
    { get: jest.fn(), setex: jest.fn(), publish: jest.fn(), del: jest.fn() } as any, // redis
    {} as any, // telemetryService
    prismaMock,
  );
}

const basePrisma = {
  busRoute: { findFirst: jest.fn(), findUnique: jest.fn() },
  parentStudentLink: { findFirst: jest.fn() },
};

describe('BusTrackingGateway.subscribe_route authorization', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rejects a socket subscribing to a route in another tenant', async () => {
    // Route exists but belongs to TENANT_B — the tenant-scoped
    // findFirst returns null for a TENANT_A user.
    basePrisma.busRoute.findFirst.mockResolvedValue(null);
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'parent-1', tenantId: TENANT_A, roles: [SystemRole.PARENT] };

    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).rejects.toThrow(WsException);
    expect(basePrisma.busRoute.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: ROUTE_ID, tenantId: TENANT_A }),
      }),
    );
  });

  it('rejects a user with no tenantId and no SUPERADMIN role', async () => {
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'u1', tenantId: null, roles: [SystemRole.PARENT] };
    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).rejects.toThrow(WsException);
    expect(basePrisma.busRoute.findFirst).not.toHaveBeenCalled();
  });

  it('rejects an authenticated user with no relationship to the route', async () => {
    basePrisma.busRoute.findFirst.mockResolvedValue({
      id: ROUTE_ID,
      tenantId: TENANT_A,
      matron: null,
    });
    basePrisma.parentStudentLink.findFirst.mockResolvedValue(null);
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'parent-2', tenantId: TENANT_A, roles: [SystemRole.PARENT] };

    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).rejects.toThrow(WsException);
  });

  it('allows a parent linked to a student on the route', async () => {
    basePrisma.busRoute.findFirst.mockResolvedValue({
      id: ROUTE_ID,
      tenantId: TENANT_A,
      matron: null,
    });
    basePrisma.parentStudentLink.findFirst.mockResolvedValue({ id: 'link-1' });
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'parent-3', tenantId: TENANT_A, roles: [SystemRole.PARENT] };

    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).resolves.toBeUndefined();
  });

  it('allows the matron assigned to the route', async () => {
    basePrisma.busRoute.findFirst.mockResolvedValue({
      id: ROUTE_ID,
      tenantId: TENANT_A,
      matron: { userId: 'matron-1' },
    });
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'matron-1', tenantId: TENANT_A, roles: [SystemRole.BUS_MATRON] };

    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).resolves.toBeUndefined();
    expect(basePrisma.parentStudentLink.findFirst).not.toHaveBeenCalled();
  });

  it('allows SUPERADMIN to subscribe to any route', async () => {
    basePrisma.busRoute.findUnique.mockResolvedValue({
      id: ROUTE_ID,
      tenantId: TENANT_B,
      matron: null,
    });
    const gateway = makeGateway(basePrisma);
    const user = { sub: 'root', tenantId: null, roles: [SystemRole.SUPERADMIN] };

    await expect(
      (gateway as any).authorizeRouteSubscription(user, ROUTE_ID),
    ).resolves.toBeUndefined();
    expect(basePrisma.busRoute.findUnique).toHaveBeenCalled();
  });
});
