import { FlightType } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ChecklistItemDto {
  @ApiProperty()
  @IsString()
  id!: string;

  @ApiProperty()
  @IsString()
  label!: string;

  @ApiProperty()
  @IsBoolean()
  required!: boolean;

  @ApiProperty()
  @IsBoolean()
  checked!: boolean;
}

export class CreateFlightLogDto {
  @ApiProperty()
  @IsString()
  aircraftId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pilotId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  authorizationId?: string;

  @ApiProperty()
  @IsDateString()
  date!: string;

  @ApiProperty()
  @IsString()
  location!: string;

  @ApiProperty({ enum: FlightType })
  @IsEnum(FlightType)
  flightType!: FlightType;

  @ApiProperty({ description: 'Duration in minutes' })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  duration!: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  distance?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  maxAltitude?: number;

  @ApiProperty()
  @IsString()
  purpose!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  incidentReport?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  remoteIdBroadcasting?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  weatherConditions?: string;

  @ApiPropertyOptional({ type: [ChecklistItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemDto)
  preFlightChecklist?: ChecklistItemDto[];

  @ApiPropertyOptional({ type: [ChecklistItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistItemDto)
  postFlightChecklist?: ChecklistItemDto[];
}

export class AmendFlightLogDto {
  @ApiProperty()
  @IsString()
  amendment!: string;
}

export class SoftDeleteFlightDto {
  @ApiProperty()
  @IsString()
  reason!: string;
}
