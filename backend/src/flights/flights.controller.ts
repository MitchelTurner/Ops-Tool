import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateFlightLogDto, UpdateFlightLogDto } from './flights.dto';
import { FlightsService } from './flights.service';
import { FlightType } from '@prisma/client';

@ApiTags('flights')
@ApiBearerAuth()
@Controller('flights')
export class FlightsController {
  constructor(private readonly flightsService: FlightsService) {}

  @Get()
  @ApiOperation({ summary: 'List flight logs for the organization' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('aircraftId') aircraftId?: string,
    @Query('pilotId') pilotId?: string,
  ) {
    return this.flightsService.list(user.orgId, { startDate, endDate, aircraftId, pilotId });
  }

  @Post()
  @ApiOperation({ summary: 'Create a flight log' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFlightLogDto) {
    return this.flightsService.create(user.orgId, dto);
  }

  @Post('import-csv')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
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
  ) {
    if (!file) throw new BadRequestException('CSV file is required.');
    return this.flightsService.importCsv(user.orgId, file, {
      aircraftId,
      pilotId,
      flightType,
      purpose,
      location,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific flight log' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.flightsService.getById(user.orgId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a flight log' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateFlightLogDto) {
    return this.flightsService.update(user.orgId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a flight log' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.flightsService.delete(user.orgId, id);
  }
}
