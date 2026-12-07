import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { WebhookSignatureGuard } from './webhook-signature.guard';

const SECRET = 'test-secret';
const BODY = Buffer.from(JSON.stringify({ orderId: 'pm_ord_1', amountCents: 5000 }));

function sign(body: Buffer, secret = SECRET) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

function makeContext(headers: any = {}, rawBody: any = BODY) {
  const req: any = { headers, rawBody };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
  } as any;
}

function makeGuard(secret: string | undefined = SECRET, provider = 'paymob') {
  const reflector: any = {
    get: jest.fn().mockReturnValue(provider),
  };
  const config: any = {
    get: jest.fn().mockImplementation((key: string) =>
      key === 'PAYMOB_HMAC_SECRET' || key === 'FAWRY_SECURITY_KEY' ? secret : undefined,
    ),
  };
  return new WebhookSignatureGuard(reflector, config);
}

describe('WebhookSignatureGuard', () => {
  it('accepts a valid signature', () => {
    const guard = makeGuard();
    expect(
      guard.canActivate(makeContext({ 'x-safy-signature': sign(BODY) })),
    ).toBe(true);
  });

  it('rejects a missing signature header', () => {
    const guard = makeGuard();
    expect(() => guard.canActivate(makeContext({}))).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a signature computed with the wrong secret', () => {
    const guard = makeGuard();
    expect(() =>
      guard.canActivate(
        makeContext({ 'x-safy-signature': sign(BODY, 'wrong-secret') }),
      ),
    ).toThrow(UnauthorizedException);
  });

  it('rejects when the provider secret is not configured (fail closed)', () => {
    const guard = makeGuard(null as any);
    expect(() =>
      guard.canActivate(makeContext({ 'x-safy-signature': sign(BODY) })),
    ).toThrow(ForbiddenException);
  });

  it('rejects when the raw body is unavailable', () => {
    const guard = makeGuard();
    expect(() =>
      guard.canActivate(makeContext({ 'x-safy-signature': sign(BODY) }, null)),
    ).toThrow(UnauthorizedException);
  });
});
