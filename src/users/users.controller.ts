import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { SessionPrincipal } from '../auth/dto/auth-response.dto';
import { ChangePasswordDto } from './change-password.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateProfileDto } from './profile.dto';
import { UsersService } from './users.service';

@Controller('users/me')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  get(@Req() { user }: { user: SessionPrincipal }) {
    return this.users.get(user.id);
  }

  @Patch()
  update(
    @Req() { user }: { user: SessionPrincipal },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.update(user.id, dto);
  }

  @Patch('password')
  @HttpCode(204)
  changePassword(
    @Req() { user }: { user: SessionPrincipal },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.users.changePassword(user.id, user.sessionId, dto);
  }
}
