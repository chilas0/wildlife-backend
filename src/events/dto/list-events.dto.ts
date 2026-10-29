import { 
    IsIn, 
    IsOptional,
} from 'class-validator';

export class ListEventsDto {

    @IsOptional()
    @IsIn(['true', 'false', 'all'])
    published?: string;
}