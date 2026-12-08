import { Injectable } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { PaymentProvidersService } from '../payments/payment-providers.service';
import { CheckoutResult } from '../payments/payment-provider.interface';

export interface PaymentIntentResult extends CheckoutResult {
  gatewayRef: string;
  orderId: string;
  paymentMethod: PaymentMethod;
  amountEGP: number;
  paymentLink?: string;
  referenceCode?: string;
  instructions: string;
}

@Injectable()
export class PaymentGatewayService {
  constructor(private readonly providers: PaymentProvidersService) {}

  /**
   * Creates a real provider checkout for the given method. The amount is
   * always taken from the server-side argument — never from the client.
   */
  async createPaymentIntent(
    method: PaymentMethod,
    amountEGP: number,
    studentId: string,
    metadata: Record<string, any> = {},
  ): Promise<PaymentIntentResult> {
    const provider = this.providers.forMethod(method);
    const checkout = await provider.createCheckout({
      reference: `topup-${studentId}-${Date.now()}`,
      amountEGP,
      studentId,
      metadata,
    });

    return {
      ...checkout,
      gatewayRef: checkout.providerOrderId,
      orderId: checkout.providerOrderId,
      paymentMethod: method,
      amountEGP,
      paymentLink: checkout.redirectUrl,
      instructions: checkout.instructions,
    };
  }
}
