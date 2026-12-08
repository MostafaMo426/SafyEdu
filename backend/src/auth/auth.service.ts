import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { nanoid } from 'nanoid';
import { runWithoutTenantScope } from '../tenant/tenant-context';
import type { User } from '@prisma/client';

export interface JwtPayload {
  sub: string;       // User UUID
  email: string;
  tenantId: string | null;
  roles: string[];   // SystemRole[] as strings
  iat?: number;
  exp?: number;
}

const ROTATION_GRACE_MS = 60_000;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds until access token expiry
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  // ──────────────────────────────────────────────────────────────
  //  Validate user credentials (called by LocalStrategy)
  // ──────────────────────────────────────────────────────────────
  async validateUser(email: string, password: string): Promise<User> {
    // Login runs in the guard phase (@Public route) before the tenant
    // interceptor — explicitly exempted; lookup is by globally-unique email.
    const user = await runWithoutTenantScope(async () =>
      this.prisma.user.findUnique({
        where: { email: email.toLowerCase().trim() },
      }),
    );

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException(
        'Your account has been suspended. Contact your school administrator.',
      );
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return user;
  }

  // ──────────────────────────────────────────────────────────────
  //  Login — issue token pair and store refresh token
  // ──────────────────────────────────────────────────────────────
  async login(
    user: User,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<TokenPair> {
    const roles = await this.getUserRoles(user.id);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roles,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = await this.issueRefreshToken(user.id, deviceInfo, ipAddress);

    // Update last login timestamp
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Cache active session in Redis for fast guard lookups
    const accessExpiresIn = this.getAccessExpiresInSeconds();
    await this.redis.setex(
      `session:${user.id}`,
      accessExpiresIn,
      JSON.stringify(payload),
    );

    return { accessToken, refreshToken, expiresIn: accessExpiresIn };
  }

  // ──────────────────────────────────────────────────────────────
  //  Refresh token rotation
  // ──────────────────────────────────────────────────────────────
  async refreshTokens(
    incomingRefreshToken: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<TokenPair> {
    // Stable lookup: SHA-256 of the opaque token. Argon2 cannot be used here —
    // its random salt makes every hash different, so verification never matched.
    const tokenHash = this.hashRefreshToken(incomingRefreshToken);

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored) {
      throw new UnauthorizedException('Refresh token invalid');
    }

    // A token that was already rotated and is being presented again is most
    // likely a concurrent retry of the same refresh (double-click, network
    // retry, two tabs). Within a short grace window we return the pair the
    // winning rotation already issued instead of nuking every session.
    // Anything older — or a token revoked without rotation (logout,
    // reuse-nuke) — is treated as replay and revokes all sessions.
    if (stored.revokedAt !== null) {
      const rotatedRecently =
        stored.rotatedAt !== null &&
        Date.now() - stored.rotatedAt.getTime() < ROTATION_GRACE_MS;
      if (rotatedRecently) {
        const issued = await this.getRotationHandoff(tokenHash);
        if (issued) {
          return issued;
        }
        throw new UnauthorizedException('Refresh token already rotated');
      }
      this.logger.warn(
        `Refresh token reuse detected for user ${stored.userId} (session ${stored.id}); revoking all sessions`,
      );
      await this.revokeAllRefreshTokens(stored.userId);
      throw new UnauthorizedException(
        'Refresh token invalid or reused. All sessions revoked.',
      );
    }

    if (stored.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Atomic rotation: only one concurrent request may flip revokedAt.
    // A count of 0 means another request won the race — same handoff path.
    const now = new Date();
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null, rotatedAt: null },
      data: { revokedAt: now, rotatedAt: now },
    });

    if (count === 0) {
      const issued = await this.getRotationHandoff(tokenHash);
      if (issued) {
        return issued;
      }
      throw new UnauthorizedException('Refresh token already rotated');
    }

    const pair = await this.login(stored.user, deviceInfo, ipAddress);

    // Handoff for concurrent retries of this same token (60s window).
    // Best-effort: if Redis is down the rotation still succeeded — the
    // client simply cannot retry with the old token (correct behavior).
    try {
      await this.redis.setex(
        `refresh_handoff:${tokenHash}`,
        ROTATION_GRACE_MS / 1000,
        JSON.stringify(pair),
      );
    } catch (error) {
      this.logger.warn(
        `Failed to store rotation handoff: ${(error as Error).message}`,
      );
    }

    return pair;
  }

  // ──────────────────────────────────────────────────────────────
  //  Logout — revoke specific refresh token and clear Redis session
  // ──────────────────────────────────────────────────────────────
  /**
   * Logout — revoke only the session whose refresh token was presented.
   * Works with the refresh token alone (no live access token required), so
   * an expired access token does not trap the session. Idempotent: unknown
   * or already-revoked tokens are a no-op.
   */
  async logout(refreshToken: string): Promise<void> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    if (!stored || stored.revokedAt !== null) {
      return;
    }
    await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.redis.del(`session:${stored.userId}`);
  }

  // ──────────────────────────────────────────────────────────────
  //  Internal helpers
  // ──────────────────────────────────────────────────────────────
  private async issueRefreshToken(
    userId: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<string> {
    const rawToken = nanoid(64); // Cryptographically random
    const tokenHash = this.hashRefreshToken(rawToken);
    const refreshExpiresIn = this.config.get<string>(
      'jwt.refreshExpiresIn',
      '7d',
    );
    const expiresAt = this.parseExpiry(refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, deviceInfo, ipAddress, expiresAt },
    });

    return rawToken;
  }

  /** SHA-256 is sufficient here: refresh tokens are 64-char random secrets. */
  private hashRefreshToken(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }

  /**
   * Reads the rotation handoff pair. If Redis is unavailable the caller must
   * fail WITHOUT treating this as token reuse — a cache outage is not an
   * attack. Returns null on miss or error (error is logged).
   */
  private async getRotationHandoff(tokenHash: string): Promise<TokenPair | null> {
    try {
      const issued = await this.redis.get(`refresh_handoff:${tokenHash}`);
      return issued ? (JSON.parse(issued) as TokenPair) : null;
    } catch (error) {
      this.logger.warn(
        `Rotation handoff lookup failed (Redis unavailable?): ${(error as Error).message}`,
      );
      throw new ConflictException(
        'Session store temporarily unavailable — please retry',
      );
    }
  }

  private async getUserRoles(userId: string): Promise<string[]> {
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return userRoles.map((ur) => ur.role.systemRole);
  }

  private async revokeAllRefreshTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.redis.del(`session:${userId}`);
  }

  /** Public wrapper for admin-initiated revocation (e.g. user deactivation). */
  async revokeAllUserSessions(userId: string): Promise<void> {
    return this.revokeAllRefreshTokens(userId);
  }

  private getAccessExpiresInSeconds(): number {
    const raw = this.config.get<string>('jwt.accessExpiresIn', '15m');
    return this.parseExpiry(raw).getTime() / 1000 - Date.now() / 1000;
  }

  private parseExpiry(expiry: string): Date {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1), 10);
    const ms =
      unit === 'd' ? value * 86_400_000 :
      unit === 'h' ? value * 3_600_000 :
      unit === 'm' ? value * 60_000 : value * 1_000;
    return new Date(Date.now() + ms);
  }
}
