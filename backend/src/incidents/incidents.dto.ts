import { IncidentSeverity, IncidentStatus } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateIncidentDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ enum: IncidentSeverity })
  @IsOptional()
  @IsEnum(IncidentSeverity)
  severity?: IncidentSeverity;

  @ApiProperty()
  @IsDateString()
  occurredAt!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  flightLogId?: string;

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
  @IsString()
  correctiveActions?: string;
}

export class UpdateIncidentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: IncidentSeverity })
  @IsOptional()
  @IsEnum(IncidentSeverity)
  severity?: IncidentSeverity;

  @ApiPropertyOptional({ enum: IncidentStatus })
  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  resolvedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  flightLogId?: string;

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
  @IsString()
  correctiveActions?: string;
}
