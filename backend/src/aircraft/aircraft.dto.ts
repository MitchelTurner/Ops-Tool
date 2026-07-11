import { AircraftStatus, EquipageType } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateAircraftDto {
  @ApiProperty()
  @IsString()
  make!: string;

  @ApiProperty()
  @IsString()
  model!: string;

  @ApiProperty()
  @IsString()
  serialNumber!: string;

  @ApiProperty()
  @IsString()
  registrationNumber!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({ enum: AircraftStatus, default: AircraftStatus.ACTIVE })
  @IsOptional()
  @IsEnum(AircraftStatus)
  status?: AircraftStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remoteIdSerial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  daaSystem?: string;
}

export class UpdateAircraftDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  make?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  registrationNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({ enum: AircraftStatus })
  @IsOptional()
  @IsEnum(AircraftStatus)
  status?: AircraftStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remoteIdSerial?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  daaSystem?: string;
}

export class CreateEquipageDto {
  @ApiProperty({ enum: EquipageType })
  @IsEnum(EquipageType)
  type!: EquipageType;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  manufacturer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  installedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
