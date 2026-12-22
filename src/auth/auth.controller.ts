import { resolveLocale } from '../email-templates/content';
import {
  Body,
  Headers,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  AuthenticatedUser,
  RegistrationResponse,
  TokenResponse,
  SessionPrincipal,
} from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(
    @Body() dto: RegisterDto,
    @Headers('accept-language') language?: string,
  ): Promise<RegistrationResponse> {
    return this.authService.register(dto, resolveLocale(language));
  }

  @Post('login')
  login(@Body() dto: LoginDto): Promise<TokenResponse> {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshTokenDto): Promise<TokenResponse> {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  logout(@Req() { user }: { user: SessionPrincipal }): Promise<void> {
    return this.authService.revokeSessions(user.id, user.sessionId);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  logoutAll(@Req() { user }: { user: SessionPrincipal }): Promise<void> {
    return this.authService.revokeSessions(user.id);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() { user }: { user: AuthenticatedUser }): AuthenticatedUser {
    return new AuthenticatedUser(user.id, user.email, user.role);
  }
}
