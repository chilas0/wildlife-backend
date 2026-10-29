import { Body, Controller, Get, Post, UseGuards, Query, ParseIntPipe, Param } from '@nestjs/common';

import { EventsService } from './events.service';

import { CreateEventDto } from './dto/create-event.dto';

import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { Role } from '@prisma/client';
import { ListEventsDto } from './dto/list-events.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';

@Controller('events')
export class EventsController {

    constructor(
        private eventsService: EventsService,
    ) { }

    @Post()
    @UseGuards(JwtAuthGuard)
    create(
        @Body() dto: CreateEventDto,
    ) {
        return this.eventsService.create(dto);
    }

    @Get()
    findAll() {
        return this.eventsService.findAll();
    }

    @Get('admin')
    @UseGuards(
        JwtAuthGuard,
        RolesGuard,
        )
        @Roles(Role.ADMIN)
    findAdmin(
        @Query() query:ListEventsDto
    ) {
        return this.eventsService.findAdmin(
            query.published,
        );
    }

    @Get(':id')
    findOne(
        @Param(
            'id',
            ParseIntPipe,
        )
        id: number
    ) {
        return this.eventsService.findOne(id);
    }
}
