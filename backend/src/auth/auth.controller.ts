import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
  Delete,
  Version,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * POST /api/v1/auth/login
   * Authenticates a user with email + password.
   * Returns a short-lived access token and a long-lived refresh token.
   */
  @Public()
  // 5 logins/min per IP+email (key generator mixes in body.email)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(LocalAuthGuard)
  @Post('login')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({ status: 200, description: 'Returns JWT token pair' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() _dto: LoginDto, @Request() req: any) {
    // LocalAuthGuard has already validated credentials and attached req.user
    return this.auth.login(
      req.user,
      req.headers['user-agent'],
      req.ip,
    );
  }

  /**
   * POST /api/v1/auth/refresh
   * Rotates the refresh token and issues a new token pair.
   */
  @Public()
  // 20 refreshes/min per IP — rotation is cheap but must not be hammered
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and get new token pair' })
  @ApiResponse({ status: 401, description: 'Invalid, expired or reused refresh token' })
  async refresh(@Body() dto: RefreshDto, @Request() req: any) {
    // The opaque refresh token in the body is the credential — no bearer JWT
    // is involved. AuthService looks the user up from the stored token hash.
    return this.auth.refreshTokens(
      dto.refreshToken,
      req.headers['user-agent'],
      req.ip,
    );
  }

  /**
   * DELETE /api/v1/auth/logout
   * Revokes the provided refresh token and clears the Redis session.
   */
  // Logout needs only the refresh token — an expired access token must not
  // trap the session. Possession of the token is the authorization.
  @Public()
  @Delete('logout')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  async logout(@Body() dto: RefreshDto) {
    await this.auth.logout(dto.refreshToken);
  }
}
