import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { FlightType, UserRole } from '@prisma/client';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { AmendFlightLogDto, CreateFlightLogDto, SoftDeleteFlightDto } from './flights.dto';
import { FlightsService } from './flights.service';

@ApiTags('flights')
@ApiBearerAuth()
@Controller('flights')
export class FlightsController {
  constructor(private readonly flightsService: FlightsService) {}

  @Get()
  @ApiOperation({ summary: 'List flight logs (paginated)' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('aircraftId') aircraftId?: string,
    @Query('pilotId') pilotId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.flightsService.list(user.orgId, {
      startDate,
      endDate,
      aircraftId,
      pilotId,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      includeDeleted: includeDeleted === 'true',
    });
  }

  @Get('checklist-defaults')
  @ApiOperation({ summary: 'Get default pre/post flight checklist templates' })
  checklistDefaults() {
    return this.flightsService.getChecklistDefaults();
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create an immutable flight log' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFlightLogDto) {
    return this.flightsService.create(user.orgId, user.sub, dto);
  }

  @Post('import-csv')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Import flight logs from DJI or Autel CSV exports' })
  importCsv(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: Express.Multer.File,
    @Body('aircraftId') aircraftId?: string,
    @Body('pilotId') pilotId?: string,
    @Body('flightType') flightType?: FlightType,
    @Body('purpose') purpose?: string,
    @Body('location') location?: string,
    @Body('authorizationId') authorizationId?: string,
  ) {
    if (!file) throw new BadRequestException('CSV file is required.');
    return this.flightsService.importCsv(user.orgId, user.sub, file, {
      aircraftId,
      pilotId,
      flightType,
      purpose,
      location,
      authorizationId,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific flight log' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.flightsService.getById(user.orgId, id);
  }

  @Post(':id/amendments')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Append an amendment note to an immutable flight log' })
  amend(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: AmendFlightLogDto,
  ) {
    return this.flightsService.amend(user.orgId, user.sub, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Soft-delete a flight log (OWNER only, audited)' })
  softDelete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SoftDeleteFlightDto,
  ) {
    return this.flightsService.softDelete(
      user.orgId,
      user.sub,
      user.role as UserRole,
      id,
      dto,
    );
  }
}
