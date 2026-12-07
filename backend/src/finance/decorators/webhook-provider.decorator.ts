import { SetMetadata } from '@nestjs/common';

/** Metadata key read by WebhookSignatureGuard to pick the provider secret. */
export const WEBHOOK_PROVIDER_KEY = 'safyedu.webhook_provider';

/** Tags a webhook route with its payment provider ('paymob' | 'fawry'). */
export const WebhookProvider = (provider: string) =>
  SetMetadata(WEBHOOK_PROVIDER_KEY, provider);
