import { 
    Injectable, 
    ConflictException, 
    UnauthorizedException 
} from "@nestjs/common";
import * as bcrypt from 'bcrypt';
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "crypto";
import { PrismaService } from "src/prisma/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { Role } from "@prisma/client";

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService
    ) {}

    async register(dto: RegisterDto) {
        const existingUser = await this.prisma.user.findUnique({
            where: {
                email: dto.email
            }
        });

        if (existingUser) {
            throw new ConflictException('User already exists');
        }

        const passwordHash = await bcrypt.hash(dto.password, 12);

        const user = await this.prisma.user.create({
            data: {
                email: dto.email,
                password: passwordHash,
                role: Role.CLIENT
            },
            select: {
                id: true,
                email: true,
            },
        });

        return user;
    }

    async login(dto: LoginDto) {
        const user = await this.prisma.user.findUnique({
            where: {
                email: dto.email
            }
        });

        if (!user || !user.isActive) {
            throw new UnauthorizedException('User not found');
        }

        const passwordValid = await bcrypt.compare(
            dto.password, 
            user.password
        );

        if(!passwordValid) {
            throw new UnauthorizedException('Invalid password');
        }

        const refreshToken = randomUUID();

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await this.prisma.authSession.create({
            data: {
                refreshToken,
                userId: user.id,
                expiresAt
            }
        });

        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role
        };

        return {
            accessToken: this.jwtService.sign(payload),
            refreshToken
        };

        // return {
        //     message: 'Login successful',
        //     refreshToken
        // };
    }
}