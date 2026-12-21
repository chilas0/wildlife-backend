import {
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { PositiveIdPipe } from '../common/http/positive-id.pipe';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';

const fields = { id: true, code: true, name: true } as const;

@Controller('locations')
class LocationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('provinces')
  provinces() {
    return this.prisma.province.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      select: fields,
    });
  }

  @Get('provinces/:id/cantons')
  async cantons(@Param('id', PositiveIdPipe) id: number) {
    const province = await this.prisma.province.findUnique({
      where: { id, isActive: true },
      select: {
        cantons: {
          where: { isActive: true },
          orderBy: { code: 'asc' },
          select: fields,
        },
      },
    });
    if (!province) throw new NotFoundException();
    return province.cantons;
  }

  @Get('cantons/:id/districts')
  async districts(@Param('id', PositiveIdPipe) id: number) {
    const canton = await this.prisma.canton.findUnique({
      where: { id, isActive: true, province: { isActive: true } },
      select: {
        districts: {
          where: { isActive: true },
          orderBy: { code: 'asc' },
          select: fields,
        },
      },
    });
    if (!canton) throw new NotFoundException();
    return canton.districts;
  }
}

@Module({ imports: [PrismaModule], controllers: [LocationsController] })
export class LocationsModule {}
