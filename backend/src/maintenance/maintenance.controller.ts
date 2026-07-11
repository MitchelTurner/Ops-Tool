import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateMaintenanceDto, UpdateMaintenanceDto } from './maintenance.dto';
import { MaintenanceService } from './maintenance.service';

@ApiTags('maintenance')
@ApiBearerAuth()
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get()
  @ApiOperation({ summary: 'List maintenance records' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.maintenanceService.list(user.orgId);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a maintenance record' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateMaintenanceDto) {
    return this.maintenanceService.create(user.orgId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific maintenance record' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.maintenanceService.getById(user.orgId, id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a maintenance record' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateMaintenanceDto,
  ) {
    return this.maintenanceService.update(user.orgId, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a maintenance record' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.maintenanceService.delete(user.orgId, id);
  }
}
