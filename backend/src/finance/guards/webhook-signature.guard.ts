import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { createHmac, timingSafeEqual } from 'crypto';
import { WEBHOOK_PROVIDER_KEY } from '../decorators/webhook-provider.decorator';

const SECRET_ENV: Record<string, string> = {
  paymob: 'PAYMOB_HMAC_SECRET',
  fawry: 'FAWRY_SECURITY_KEY',
};

/**
 * Verifies payment-gateway webhooks.
 *
 * Gateways must send `x-safy-signature: sha256=<hex hmac of the raw request
 * body keyed by the provider secret>`. Verification fails closed: if the
 * provider secret is not configured, or the signature is missing/invalid,
 * the request is rejected before any wallet mutation can happen.
 */
@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  private readonly logger = new Logger(WebhookSignatureGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const provider = this.reflector.get<string>(
      WEBHOOK_PROVIDER_KEY,
      context.getHandler(),
    );
    const secretEnv = provider ? SECRET_ENV[provider] : undefined;
    const secret = secretEnv
      ? this.config.get<string>(secretEnv)
      : undefined;

    if (!secret) {
      this.logger.error(
        `Payment webhook rejected: ${secretEnv ?? 'unknown provider'} secret is not configured`,
      );
      throw new ForbiddenException('Webhook verification is not configured');
    }

    const req = context.switchToHttp().getRequest();
    const signature = req.headers?.['x-safy-signature'];
    const rawBody = req.rawBody as Buffer | undefined;

    if (typeof signature !== 'string' || !Buffer.isBuffer(rawBody)) {
      throw new UnauthorizedException('Missing webhook signature');
    }

    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const provided = Buffer.from(signature.replace(/^sha256=/, ''), 'utf8');
    const wanted = Buffer.from(expected, 'utf8');

    if (provided.length !== wanted.length || !timingSafeEqual(provided, wanted)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return true;
  }
}
