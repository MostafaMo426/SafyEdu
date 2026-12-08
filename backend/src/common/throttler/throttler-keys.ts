import { createHash } from 'crypto';
import { ExecutionContext } from '@nestjs/common';
import { ThrottlerGenerateKeyFunction } from '@nestjs/throttler';

/**
 * Throttler key generator. Mirrors the default (sha256 of
 * "Class-handler-throttlerName-tracker") but additionally mixes in the
 * request body's `email` field when present, so credential endpoints like
 * /auth/login are limited per IP+email rather than per IP alone.
 */
export const generateThrottlerKey: ThrottlerGenerateKeyFunction = (
  context: ExecutionContext,
  tracker: string,
  throttlerName: string,
) => {
  let email = '';
  try {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest();
      const raw = req?.body?.email;
      if (typeof raw === 'string') email = raw.trim().toLowerCase();
    }
  } catch {
    // Never let key generation break a request
  }
  const prefix = `${context.getClass().name}-${context.getHandler().name}-${throttlerName}`;
  return createHash('sha256')
    .update(`${prefix}-${tracker}-${email}`)
    .digest('hex');
};
