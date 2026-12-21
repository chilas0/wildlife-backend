import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  internationalPhone,
  normalizePhone,
  trimText,
  whenProvided,
} from './profile.dto';

export class CreateAddressDto {
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label!: string;

  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  recipientName!: string;

  @Transform(normalizePhone)
  @Matches(internationalPhone)
  phone!: string;

  @IsInt()
  @Min(1)
  @Max(2147483647)
  districtId!: number;

  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  addressLine!: string;

  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  postalCode?: string | null;

  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  additionalInstructions?: string | null;

  @ValidateIf(whenProvided)
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto implements Omit<
  Partial<CreateAddressDto>,
  'isDefault'
> {
  @ValidateIf(whenProvided)
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label?: string;

  @ValidateIf(whenProvided)
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  recipientName?: string;

  @ValidateIf(whenProvided)
  @Transform(normalizePhone)
  @Matches(internationalPhone)
  phone?: string;

  @ValidateIf(whenProvided)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  districtId?: number;

  @ValidateIf(whenProvided)
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  addressLine?: string;

  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  postalCode?: string | null;

  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  additionalInstructions?: string | null;
}
