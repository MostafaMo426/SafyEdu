import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Request,
  Version,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { WalletService } from '../services/wallet.service';
import { TopUpRequestDto } from '../dto/topup.dto';

@ApiTags('Finance - Wallet & Payments')
@Controller({ path: 'wallet', version: '1' })
export class PaymentController {
  constructor(private readonly walletService: WalletService) {}

  /**
   * POST /api/v1/wallet/topup
   * Allows a parent to initiate a digital wallet top-up for tuition or canteen spending.
   * Generates gateway instructions (Paymob iframe link, Fawry reference code, or InstaPay IPA).
   */
  @ApiBearerAuth('access-token')
  @Post('topup')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Initiate a wallet top-up',
    description:
      'Creates a pending double-entry transaction and returns Egyptian payment gateway instructions (Paymob, Fawry kiosk code, or InstaPay).',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment intent generated successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Student profile or wallet not found',
  })
  async initiateTopUp(@Body() dto: TopUpRequestDto, @Request() req: any) {
    const requestingUserId = req.user?.sub;
    return this.walletService.initiateTopUp(
      dto.studentId,
      dto.amountEGP,
      dto.paymentMethod,
      requestingUserId,
      req.user?.roles ?? [],
    );
  }

  /**
   * GET /api/v1/wallet/:studentId
   * Retrieves student wallet balance, daily limits, and recent transaction history.
   */
  @ApiBearerAuth('access-token')
  @Get(':studentId')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get student wallet balance and ledger history' })
  @ApiResponse({ status: 200, description: 'Returns wallet details and recent transactions' })
  // Accepts a wallet/user/studentProfile UUID or a studentCode — resolved
  // by WalletService.studentIdentifierWhere (tenant-scoped, 404 on miss).
  async getWallet(@Param('studentId') studentId: string, @Request() req: any) {
    return this.walletService.getWallet(studentId, {
      sub: req.user?.sub,
      roles: req.user?.roles ?? [],
    });
  }
}
