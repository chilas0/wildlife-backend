import { EventAccess } from "@prisma/client";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class CreateEventDto {

    @IsString()
    title!: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsEnum(EventAccess)
    access?: EventAccess;
}
