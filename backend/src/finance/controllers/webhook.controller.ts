import { Controller, Post, Body, HttpCode, HttpStatus, Version, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator';
import { WalletService } from '../services/wallet.service';
import { PaymobWebhookDto } from '../dto/topup.dto';
import { WebhookSignatureGuard } from '../guards/webhook-signature.guard';
import { WebhookProvider } from '../decorators/webhook-provider.decorator';

@ApiTags('Finance - Payment Webhooks')
@Controller({ path: 'webhooks', version: '1' })
@Public()
export class WebhookController {
  constructor(private readonly walletService: WalletService) {}

  /**
   * POST /api/v1/webhooks/paymob
   * Requires `x-safy-signature: sha256=<HMAC-SHA256 of raw body>` keyed by
   * PAYMOB_HMAC_SECRET.
   */
  @Post('paymob')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseGuards(WebhookSignatureGuard)
  @WebhookProvider('paymob')
  @ApiOperation({ summary: 'Paymob webhook endpoint' })
  @ApiResponse({ status: 200, description: 'Processed successfully' })
  @ApiResponse({ status: 401, description: 'Missing or invalid signature' })
  async handlePaymob(@Body() dto: PaymobWebhookDto) {
    const amountEGP = dto.amountCents / 100;
    const ref = dto.gatewayRef || dto.orderId;
    return this.walletService.processWebhookConfirmation(ref, amountEGP, dto);
  }

  /**
   * POST /api/v1/webhooks/fawry
   * Requires `x-safy-signature: sha256=<HMAC-SHA256 of raw body>` keyed by
   * FAWRY_SECURITY_KEY.
   */
  @Post('fawry')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseGuards(WebhookSignatureGuard)
  @WebhookProvider('fawry')
  @ApiOperation({ summary: 'Fawry kiosk webhook endpoint' })
  @ApiResponse({ status: 200, description: 'Processed successfully' })
  @ApiResponse({ status: 401, description: 'Missing or invalid signature' })
  async handleFawry(@Body() payload: { orderId: string; amountEGP: number }) {
    return this.walletService.processWebhookConfirmation(
      payload.orderId,
      payload.amountEGP,
      payload,
    );
  }
}
