import { PilotStatus } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreatePilotDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  part107CertNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  part107ExpiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  medicalExpiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  trainingCompletedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  recurrentTrainingDue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  flightReviewDue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ enum: PilotStatus })
  @IsOptional()
  @IsEnum(PilotStatus)
  status?: PilotStatus;
}

export class UpdatePilotDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  part107CertNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  part107ExpiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  medicalExpiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  trainingCompletedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  recurrentTrainingDue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  flightReviewDue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ enum: PilotStatus })
  @IsOptional()
  @IsEnum(PilotStatus)
  status?: PilotStatus;
}

export class CreateCertificationDto {
  @ApiProperty()
  @IsString()
  type!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  certNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  issuingBody?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentUrl?: string;
}
