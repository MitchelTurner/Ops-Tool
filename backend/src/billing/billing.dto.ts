import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCheckoutDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  priceId!: string;
}

export class PortalDto {
  @ApiProperty()
  @IsString()
  @IsOptional()
  returnUrl?: string;
}
