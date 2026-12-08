import {
  Controller,
  Post,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  Version,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator';
import { WalletService } from '../services/wallet.service';
import { PaymobWebhookDto } from '../dto/topup.dto';
import { WebhookSignatureGuard } from '../guards/webhook-signature.guard';
import { WebhookProvider } from '../decorators/webhook-provider.decorator';
import { PaymobProvider } from '../payments/paymob.provider';

@ApiTags('Finance - Payment Webhooks')
@Controller({ path: 'webhooks', version: '1' })
@Public()
export class WebhookController {
  constructor(
    private readonly walletService: WalletService,
    private readonly paymob: PaymobProvider,
  ) {}

  /**
   * POST /api/v1/webhooks/paymob?hmac=<hex>
   * Paymob Transaction Processed Callback. The HMAC is verified inside
   * PaymobProvider.verifyCallback using Paymob's documented field order —
   * this is the only endpoint that can credit a wallet. The user-facing
   * redirect (Transaction Response callback) is never wired to crediting.
   */
  @Post('paymob')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Paymob webhook endpoint' })
  @ApiResponse({ status: 200, description: 'Processed successfully' })
  @ApiResponse({ status: 401, description: 'Missing or invalid HMAC' })
  async handlePaymob(@Body() body: any, @Query('hmac') hmac?: string) {
    const payment = this.paymob.verifyCallback(body, hmac);
    return this.walletService.processPaymobCallback(payment);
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
