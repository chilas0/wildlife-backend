import { Prisma } from '@prisma/client';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateEventDto } from './dto/create-event.dto';

import { NotFoundException } from '@nestjs/common';

@Injectable()
export class EventsService {

    constructor(
        private prisma: PrismaService,
    ) { }

    async create(dto: CreateEventDto) {
        const slug = 
        dto.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-') // Replace non-alphanumeric characters with hyphens
        .replace(/^-+|-+$/g, ''); // Remove leading and trailing hyphens

        return this.prisma.event.create({ 
            data: { 
                title: dto.title,
                description: dto.description,
                access: dto.access,
                slug,
            },
        });
    }

    async findAll() {
        return this.prisma.event.findMany({
            where: {
                isActive: true,
                isPublished: true
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findAdmin(
        published?: string,
    ) {
        const where: Prisma.EventWhereInput = {
            isActive: true,
        };

        if (published === 'true') {
            where.isPublished = true;
        }
        else if (published === 'false') {
            where.isPublished = false;
        }
        else if (published !== 'all') {
            // default
            where.isPublished = true;
        }

        return this.prisma.event.findMany({
            where,
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(id: number) {

        const event = 
        await this.prisma.event.findUnique({
            where: { 
                id,
                isActive: true,
            },
        });
        if (!event) {
            throw new NotFoundException(
                'Event not found'
            );
        }
        return event;
    }
}
