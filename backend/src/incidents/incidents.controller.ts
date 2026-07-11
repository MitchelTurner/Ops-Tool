import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateIncidentDto, UpdateIncidentDto } from './incidents.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('incidents')
@ApiBearerAuth()
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'List incidents' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.incidentsService.list(user.orgId);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Report an incident' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateIncidentDto) {
    return this.incidentsService.create(user.orgId, user.sub, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an incident' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.incidentsService.getById(user.orgId, id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update an incident' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateIncidentDto,
  ) {
    return this.incidentsService.update(user.orgId, user.sub, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete an incident' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.incidentsService.delete(user.orgId, user.sub, id);
  }
}
