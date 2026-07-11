import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { AircraftService } from './aircraft.service';
import { CreateAircraftDto, UpdateAircraftDto } from './aircraft.dto';

@ApiTags('aircraft')
@ApiBearerAuth()
@Controller('aircraft')
export class AircraftController {
  constructor(private readonly aircraftService: AircraftService) {}

  @Get()
  @ApiOperation({ summary: 'List aircraft for the organization' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.aircraftService.list(user.orgId);
  }

  @Post()
  @ApiOperation({ summary: 'Create an aircraft record' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAircraftDto) {
    return this.aircraftService.create(user.orgId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific aircraft' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.aircraftService.getById(user.orgId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an aircraft record' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateAircraftDto) {
    return this.aircraftService.update(user.orgId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an aircraft record' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.aircraftService.delete(user.orgId, id);
  }
}
