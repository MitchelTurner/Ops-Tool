import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { AircraftService } from './aircraft.service';
import { CreateAircraftDto, CreateEquipageDto, UpdateAircraftDto } from './aircraft.dto';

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
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create an aircraft record' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAircraftDto) {
    return this.aircraftService.create(user.orgId, user.sub, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific aircraft' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.aircraftService.getById(user.orgId, id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update an aircraft record' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAircraftDto,
  ) {
    return this.aircraftService.update(user.orgId, user.sub, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete an aircraft record' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.aircraftService.delete(user.orgId, user.sub, id);
  }

  @Post(':id/equipage')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add equipage to an aircraft' })
  addEquipage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateEquipageDto,
  ) {
    return this.aircraftService.addEquipage(user.orgId, user.sub, id, dto);
  }

  @Delete(':id/equipage/:equipageId')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove equipage from an aircraft' })
  deleteEquipage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('equipageId') equipageId: string,
  ) {
    return this.aircraftService.deleteEquipage(user.orgId, user.sub, id, equipageId);
  }
}
