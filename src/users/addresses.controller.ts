import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { SessionPrincipal } from '../auth/dto/auth-response.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PositiveIdPipe } from '../common/http/positive-id.pipe';
import { CreateAddressDto, UpdateAddressDto } from './address.dto';
import { AddressesService } from './addresses.service';

@Controller('users/me/addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  list(@Req() { user }: { user: SessionPrincipal }) {
    return this.addresses.list(user.id);
  }

  @Get(':id')
  get(
    @Req() { user }: { user: SessionPrincipal },
    @Param('id', PositiveIdPipe) id: number,
  ) {
    return this.addresses.get(user.id, id);
  }

  @Post()
  create(
    @Req() { user }: { user: SessionPrincipal },
    @Body() dto: CreateAddressDto,
  ) {
    return this.addresses.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @Req() { user }: { user: SessionPrincipal },
    @Param('id', PositiveIdPipe) id: number,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addresses.update(user.id, id, dto);
  }

  @Patch(':id/default')
  setDefault(
    @Req() { user }: { user: SessionPrincipal },
    @Param('id', PositiveIdPipe) id: number,
  ) {
    return this.addresses.setDefault(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Req() { user }: { user: SessionPrincipal },
    @Param('id', PositiveIdPipe) id: number,
  ) {
    return this.addresses.remove(user.id, id);
  }
}
