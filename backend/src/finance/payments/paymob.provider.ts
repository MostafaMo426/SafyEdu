import {
  Injectable,
  Logger,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import {
  CheckoutRequest,
  CheckoutResult,
  PaymentProvider,
  VerifiedPayment,
} from './payment-provider.interface';

/**
 * Real Paymob Accept integration.
 *
 * Flow (server side only — the client never sends an amount):
 *   1. POST /api/auth/tokens               → auth token (cached)
 *   2. POST /api/ecommerce/orders          → order id, amount in cents
 *   3. POST /api/acceptance/payment_keys   → payment token
 *   4. Client opens the iframe/unified-checkout URL with that token.
 *
 * Callback verification follows Paymob's documented HMAC scheme:
 * HMAC-SHA512 over the concatenation (no separator) of 20 fields in the
 * documented order, hex-encoded, compared to the `hmac` query parameter.
 * Doc: https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
 */
@Injectable()
export class PaymobProvider implements PaymentProvider {
  readonly name = 'paymob';
  private readonly logger = new Logger(PaymobProvider.name);

  private authTokenCache: { token: string; expiresAt: number } | null = null;

  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return (
      this.config.get<string>('PAYMOB_BASE_URL') ??
      'https://accept.paymob.com'
    ).replace(/\/$/, '');
  }

  private get apiKey(): string {
    return this.config.get<string>('PAYMOB_API_KEY') ?? '';
  }

  private get integrationId(): number {
    return Number(this.config.get<string>('PAYMOB_INTEGRATION_ID') ?? 0);
  }

  private get hmacSecret(): string {
    return this.config.get<string>('PAYMOB_HMAC_SECRET') ?? '';
  }

  // ── Auth ──────────────────────────────────────────────────────────

  private async getAuthToken(): Promise<string> {
    if (this.authTokenCache && this.authTokenCache.expiresAt > Date.now() + 30_000) {
      return this.authTokenCache.token;
    }
    const res = await fetch(`${this.baseUrl}/api/auth/tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: this.apiKey }),
    });
    const data: any = await res.json();
    const token = data?.token;
    if (!res.ok || !token) {
      // Never log the api_key or response body — may echo credentials.
      this.logger.error(`Paymob auth failed: HTTP ${res.status}`);
      throw new Error('Paymob authentication failed');
    }
    const ttlMs = (Number(data?.expires_in) || 3300) * 1000;
    this.authTokenCache = { token, expiresAt: Date.now() + ttlMs };
    return token;
  }

  // ── Checkout ──────────────────────────────────────────────────────

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    if (!this.apiKey || !this.integrationId) {
      throw new Error('Paymob is not configured (PAYMOB_API_KEY / PAYMOB_INTEGRATION_ID)');
    }
    const authToken = await this.getAuthToken();
    const amountCents = Math.round(req.amountEGP * 100);

    // 1. Register the order — amount is server-side only.
    const orderRes = await fetch(`${this.baseUrl}/api/ecommerce/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        delivery_needed: false,
        amount_cents: amountCents,
        currency: 'EGP',
        items: [
          {
            name: 'SafyEdu Wallet Top-up',
            amount_cents: amountCents,
            description: `Wallet top-up ${req.reference}`,
            quantity: 1,
          },
        ],
      }),
    });
    const order: any = await orderRes.json();
    const orderId = order?.id;
    if (!orderRes.ok || !orderId) {
      this.logger.error(`Paymob order registration failed: HTTP ${orderRes.status}`);
      throw new Error('Paymob order registration failed');
    }

    // 2. Request the payment key for the iframe/unified checkout.
    const billing = req.metadata?.billing ?? {};
    const keyRes = await fetch(`${this.baseUrl}/api/acceptance/payment_keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        amount_cents: amountCents,
        expiration: Math.floor(Date.now() / 1000) + 30 * 60,
        order_id: orderId,
        billing_data: {
          apartment: billing.apartment ?? 'NA',
          email: billing.email ?? 'parent@safyedu.local',
          floor: billing.floor ?? 'NA',
          first_name: billing.firstName ?? 'Safy',
          street: billing.street ?? 'NA',
          building: billing.building ?? 'NA',
          phone_number: billing.phone ?? '+201000000000',
          shipping_method: 'PKG',
          postal_code: billing.postalCode ?? 'NA',
          city: billing.city ?? 'Cairo',
          country: billing.country ?? 'EG',
          last_name: billing.lastName ?? 'Edu',
          state: billing.state ?? 'Cairo',
        },
        currency: 'EGP',
        integration_id: this.integrationId,
        lock_order_when_paid: false,
      }),
    });
    const keyData: any = await keyRes.json();
    const paymentToken = keyData?.token;
    if (!keyRes.ok || !paymentToken) {
      this.logger.error(`Paymob payment key request failed: HTTP ${keyRes.status}`);
      throw new Error('Paymob payment key request failed');
    }

    return {
      redirectUrl: `${this.baseUrl}/api/acceptance/iframes/${this.integrationId}?payment_token=${paymentToken}`,
      providerOrderId: String(orderId),
      providerTransactionId: paymentToken,
      amountCents,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      instructions:
        'Redirect the user to paymentLink to complete the payment via Paymob secure checkout.',
    };
  }

  // ── Callback verification ─────────────────────────────────────────

  /**
   * Concatenates the callback transaction fields in Paymob's documented
   * order (no separator). Exported for the doc-example regression test.
   * Doc: https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback
   */
  static concatHmacFields(obj: any): string {
    const str = (v: any) => (v === null || v === undefined ? '' : String(v));
    return [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured,
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      obj.order?.id,
      obj.owner,
      obj.pending,
      obj.source_data?.pan,
      obj.source_data?.sub_type,
      obj.source_data?.type,
      obj.success,
    ].map(str).join('');
  }

  /**
   * Paymob Transaction Processed Callback: POST body is
   * `{ type, obj: <transaction> }` and the HMAC arrives as the `hmac`
   * query parameter. Field order is Paymob's documented order — do not
   * reorder.
   */
  verifyCallback(rawBody: any, hmac?: string): VerifiedPayment {
    const obj = rawBody?.obj ?? rawBody;
    if (!obj || typeof obj !== 'object' || !hmac) {
      throw new UnauthorizedException('Missing Paymob callback data or hmac');
    }
    if (!this.hmacSecret) {
      this.logger.error('Paymob HMAC secret is not configured');
      throw new UnauthorizedException('Webhook verification is not configured');
    }

    const concatenated = PaymobProvider.concatHmacFields(obj);

    const expected = createHmac('sha512', this.hmacSecret)
      .update(concatenated)
      .digest('hex');
    const provided = Buffer.from(hmac, 'utf8');
    const wanted = Buffer.from(expected, 'utf8');
    if (provided.length !== wanted.length || !timingSafeEqual(provided, wanted)) {
      throw new UnauthorizedException('Invalid Paymob callback HMAC');
    }

    return {
      provider: this.name,
      providerOrderId: String(obj.order?.id ?? ''),
      providerTransactionId: String(obj.id ?? ''),
      amountCents: Number(obj.amount_cents ?? 0),
      success: obj.success === true,
      raw: obj,
    };
  }

  // ── Refund ────────────────────────────────────────────────────────

  async refund(providerTransactionId: string, amountCents: number) {
    const authToken = await this.getAuthToken();
    const res = await fetch(`${this.baseUrl}/api/acceptance/void_refund/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        transaction_id: Number(providerTransactionId),
        amount_cents: amountCents,
      }),
    });
    if (!res.ok) {
      this.logger.error(`Paymob refund failed: HTTP ${res.status}`);
      throw new Error('Paymob refund failed');
    }
    const data: any = await res.json();
    return { refundId: data?.id ? String(data.id) : undefined };
  }
}
