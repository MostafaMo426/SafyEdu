import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

const USER_ID = 'u-1';
const RAW_TOKEN = 'opaque-refresh-token-abc123';
const sha256 = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');
const HANDOFF_KEY = `refresh_handoff:${sha256(RAW_TOKEN)}`;

function makeUser() {
  return {
    id: USER_ID,
    email: 'parent@safyedu.local',
    tenantId: 't-1',
    status: 'ACTIVE',
    passwordHash: 'x',
  } as any;
}

function makePrisma(storedToken: any = null, rotateCount = 1) {
  return {
    refreshToken: {
      findUnique: jest.fn().mockResolvedValue(storedToken),
      updateMany: jest.fn().mockResolvedValue({ count: rotateCount }),
      create: jest.fn().mockResolvedValue({}),
    },
    user: { update: jest.fn().mockResolvedValue({}) },
    userRole: { findMany: jest.fn().mockResolvedValue([]) },
  } as any;
}

function makeService(storedToken: any = null, opts: any = {}) {
  const prisma = makePrisma(storedToken, opts.rotateCount ?? 1);
  const jwt = { sign: jest.fn().mockReturnValue('new-access-token') } as any;
  const config = {
    get: jest.fn().mockImplementation((k: string, d?: string) =>
      k === 'jwt.accessExpiresIn' ? '15m' : d,
    ),
  } as any;
  const redis = {
    setex: jest.fn().mockResolvedValue('OK'),
    get: jest.fn().mockResolvedValue(opts.handoff ?? null),
    del: jest.fn().mockResolvedValue(1),
  } as any;
  return { service: new AuthService(prisma, jwt, config, redis), prisma, redis };
}

function storedRow(overrides: any = {}) {
  return {
    id: 'rt-1',
    userId: USER_ID,
    tokenHash: sha256(RAW_TOKEN),
    revokedAt: null,
    rotatedAt: null,
    expiresAt: new Date(Date.now() + 86_400_000),
    user: makeUser(),
    ...overrides,
  };
}

describe('AuthService.refreshTokens', () => {
  it('rotates a valid refresh token atomically and returns a new pair', async () => {
    const { service, prisma, redis } = makeService(storedRow());
    const pair = await service.refreshTokens(RAW_TOKEN);
    expect(pair.accessToken).toBe('new-access-token');
    expect(typeof pair.refreshToken).toBe('string');
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tokenHash: sha256(RAW_TOKEN) } }),
    );
    // Conditional atomic rotation — only flips if still unrevoked.
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'rt-1', revokedAt: null, rotatedAt: null },
        data: {
          revokedAt: expect.any(Date),
          rotatedAt: expect.any(Date),
        },
      }),
    );
    // Handoff stored for concurrent retries.
    expect(redis.setex).toHaveBeenCalledWith(
      HANDOFF_KEY,
      60,
      JSON.stringify(pair),
    );
  });

  it('returns the already-issued pair on a concurrent retry within the grace window', async () => {
    const issuedPair = {
      accessToken: 'winner-access',
      refreshToken: 'winner-refresh',
      expiresIn: 900,
    };
    const { service } = makeService(
      storedRow({ revokedAt: new Date(), rotatedAt: new Date() }),
      { handoff: JSON.stringify(issuedPair) },
    );
    const pair = await service.refreshTokens(RAW_TOKEN);
    expect(pair).toEqual(issuedPair);
  });

  it('rejects without nuking sessions when rotation race is lost and no handoff exists', async () => {
    const { service, prisma } = makeService(storedRow(), { rotateCount: 0 });
    await expect(service.refreshTokens(RAW_TOKEN)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    // family revoke = updateMany with only userId+revokedAt (no id)
    const familyRevokes = prisma.refreshToken.updateMany.mock.calls.filter(
      ([arg]: any) => arg.where?.userId === USER_ID && !arg.where?.id,
    );
    expect(familyRevokes).toHaveLength(0);
  });

  it('rejects an unknown token without touching other sessions', async () => {
    const { service, prisma } = makeService(null);
    await expect(service.refreshTokens('nope')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('revokes ALL sessions when a stale rotated token is replayed', async () => {
    const stale = new Date(Date.now() - 120_000); // outside 60s window
    const { service, prisma } = makeService(
      storedRow({ revokedAt: stale, rotatedAt: stale }),
    );
    await expect(service.refreshTokens(RAW_TOKEN)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID, revokedAt: null } }),
    );
  });

  it('revokes ALL sessions when a logged-out (non-rotated) token is replayed', async () => {
    const { service, prisma } = makeService(
      storedRow({ revokedAt: new Date(), rotatedAt: null }),
    );
    await expect(service.refreshTokens(RAW_TOKEN)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID, revokedAt: null } }),
    );
  });

  it('rejects an expired token', async () => {
    const { service } = makeService(
      storedRow({ expiresAt: new Date(Date.now() - 1000) }),
    );
    await expect(service.refreshTokens(RAW_TOKEN)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('AuthService.logout', () => {
  it('revokes only the presented session, derived from the token alone', async () => {
    const { service, prisma, redis } = makeService(storedRow());
    await service.logout(RAW_TOKEN);
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: sha256(RAW_TOKEN) },
    });
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 'rt-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(redis.del).toHaveBeenCalledWith(`session:${USER_ID}`);
  });

  it('is a no-op for unknown or already-revoked tokens', async () => {
    const { service: s1, prisma: p1 } = makeService(null);
    await s1.logout('unknown');
    expect(p1.refreshToken.updateMany).not.toHaveBeenCalled();

    const { service: s2, prisma: p2 } = makeService(
      storedRow({ revokedAt: new Date() }),
    );
    await s2.logout(RAW_TOKEN);
    expect(p2.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
