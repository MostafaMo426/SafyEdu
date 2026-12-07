import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

const USER_ID = 'u-1';
const RAW_TOKEN = 'opaque-refresh-token-abc123';
const sha256 = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

function makeUser() {
  return {
    id: USER_ID,
    email: 'parent@safyedu.local',
    tenantId: 't-1',
    status: 'ACTIVE',
    passwordHash: 'x',
  } as any;
}

function makePrisma(storedToken: any = null) {
  return {
    refreshToken: {
      findUnique: jest.fn().mockResolvedValue(storedToken),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      create: jest.fn().mockResolvedValue({}),
    },
    user: { update: jest.fn().mockResolvedValue({}) },
    userRole: { findMany: jest.fn().mockResolvedValue([]) },
  } as any;
}

function makeService(storedToken: any = null) {
  const prisma = makePrisma(storedToken);
  const jwt = { sign: jest.fn().mockReturnValue('new-access-token') } as any;
  const config = {
    get: jest.fn().mockImplementation((k: string, d?: string) =>
      k === 'jwt.accessExpiresIn' ? '15m' : d,
    ),
  } as any;
  const redis = {
    setex: jest.fn().mockResolvedValue('OK'),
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
    expiresAt: new Date(Date.now() + 86_400_000),
    user: makeUser(),
    ...overrides,
  };
}

describe('AuthService.refreshTokens', () => {
  it('rotates a valid refresh token and returns a new pair', async () => {
    const { service, prisma } = makeService(storedRow());
    const pair = await service.refreshTokens(RAW_TOKEN);
    expect(pair.accessToken).toBe('new-access-token');
    expect(typeof pair.refreshToken).toBe('string');
    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tokenHash: sha256(RAW_TOKEN) } }),
    );
    expect(prisma.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'rt-1' },
        data: {
          revokedAt: expect.any(Date),
          rotatedAt: expect.any(Date),
        },
      }),
    );
  });

  it('rejects an unknown token without touching other sessions', async () => {
    const { service, prisma } = makeService(null);
    await expect(service.refreshTokens('nope')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('revokes ALL sessions when a revoked token is replayed', async () => {
    const { service, prisma } = makeService(
      storedRow({ revokedAt: new Date() }),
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
  it('revokes only the presented refresh token for that user', async () => {
    const { service, prisma, redis } = makeService();
    await service.logout(USER_ID, RAW_TOKEN);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, tokenHash: sha256(RAW_TOKEN), revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(redis.del).toHaveBeenCalledWith(`session:${USER_ID}`);
  });
});
