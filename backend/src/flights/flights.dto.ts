import { FlightType } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFlightLogDto {
  @ApiProperty()
  @IsString()
  aircraftId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pilotId?: string;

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
}

export class UpdateFlightLogDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  aircraftId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pilotId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ enum: FlightType })
  @IsOptional()
  @IsEnum(FlightType)
  flightType?: FlightType;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  @Min(1)
  duration?: number;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  purpose?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  incidentReport?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  remoteIdBroadcasting?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  weatherConditions?: string;
}
