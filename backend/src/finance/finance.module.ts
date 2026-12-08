import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WalletService } from './services/wallet.service';
import { PaymentGatewayService } from './services/payment-gateway.service';
import { PaymentProvidersService } from './payments/payment-providers.service';
import { PaymobProvider } from './payments/paymob.provider';
import { FawryProvider, InstaPayProvider } from './payments/stub.providers';
import { PaymentController } from './controllers/payment.controller';
import { WebhookController } from './controllers/webhook.controller';

@Module({
  imports: [ConfigModule],
  controllers: [PaymentController, WebhookController],
  providers: [
    WalletService,
    PaymentGatewayService,
    PaymentProvidersService,
    PaymobProvider,
    FawryProvider,
    InstaPayProvider,
  ],
  exports: [WalletService, PaymentGatewayService, PaymentProvidersService],
})
export class FinanceModule {}
