import { Injectable, NotImplementedException } from '@nestjs/common';
import {
  CheckoutRequest,
  CheckoutResult,
  PaymentProvider,
  VerifiedPayment,
} from './payment-provider.interface';

/** Fawry stays a stub until the real integration lands. */
@Injectable()
export class FawryProvider implements PaymentProvider {
  readonly name = 'fawry';

  createCheckout(_req: CheckoutRequest): Promise<CheckoutResult> {
    throw new NotImplementedException('Fawry payments are not yet implemented');
  }

  verifyCallback(_rawBody: any, _credential?: string): VerifiedPayment {
    throw new NotImplementedException('Fawry callbacks are not yet implemented');
  }

  refund(_id: string, _amountCents: number): Promise<{ refundId?: string }> {
    throw new NotImplementedException('Fawry refunds are not yet implemented');
  }
}

/** InstaPay stays a stub until the real integration lands. */
@Injectable()
export class InstaPayProvider implements PaymentProvider {
  readonly name = 'instapay';

  createCheckout(_req: CheckoutRequest): Promise<CheckoutResult> {
    throw new NotImplementedException('InstaPay payments are not yet implemented');
  }

  verifyCallback(_rawBody: any, _credential?: string): VerifiedPayment {
    throw new NotImplementedException('InstaPay callbacks are not yet implemented');
  }

  refund(_id: string, _amountCents: number): Promise<{ refundId?: string }> {
    throw new NotImplementedException('InstaPay refunds are not yet implemented');
  }
}
