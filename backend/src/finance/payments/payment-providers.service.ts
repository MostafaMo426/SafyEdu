import { Injectable, BadRequestException } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { PaymentProvider } from './payment-provider.interface';
import { PaymobProvider } from './paymob.provider';
import { FawryProvider, InstaPayProvider } from './stub.providers';

/**
 * Registry mapping PaymentMethod → PaymentProvider implementation.
 * Adding a provider = one class + one entry here.
 */
@Injectable()
export class PaymentProvidersService {
  private readonly providers = new Map<PaymentMethod, PaymentProvider>();

  constructor(
    paymob: PaymobProvider,
    fawry: FawryProvider,
    instapay: InstaPayProvider,
  ) {
    this.providers.set(PaymentMethod.PAYMOB_CARD, paymob);
    this.providers.set(PaymentMethod.PAYMOB_WALLET, paymob);
    this.providers.set(PaymentMethod.CARD, paymob);
    this.providers.set(PaymentMethod.FAWRY, fawry);
    this.providers.set(PaymentMethod.INSTAPAY, instapay);
  }

  forMethod(method: PaymentMethod): PaymentProvider {
    const provider = this.providers.get(method);
    if (!provider) {
      throw new BadRequestException(`Unsupported payment method: ${method}`);
    }
    return provider;
  }
}
