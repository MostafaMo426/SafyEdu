import { SetMetadata } from '@nestjs/common';

/**
 * Metadata key read by JwtAuthGuard to skip authentication.
 * Apply @Public() only to routes that must be reachable without a
 * valid access token (login, register, health checks, payment webhooks).
 */
export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
