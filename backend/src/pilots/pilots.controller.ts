import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateCertificationDto, CreatePilotDto, UpdatePilotDto } from './pilots.dto';
import { PilotsService } from './pilots.service';

@ApiTags('pilots')
@ApiBearerAuth()
@Controller('pilots')
export class PilotsController {
  constructor(private readonly pilotsService: PilotsService) {}

  @Get()
  @ApiOperation({ summary: 'List pilots' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.pilotsService.list(user.orgId);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a pilot record' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePilotDto) {
    return this.pilotsService.create(user.orgId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific pilot' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.pilotsService.getById(user.orgId, id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a pilot record' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdatePilotDto) {
    return this.pilotsService.update(user.orgId, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a pilot record' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.pilotsService.delete(user.orgId, id);
  }

  @Get(':id/certifications')
  @ApiOperation({ summary: 'List pilot certifications' })
  getCertifications(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.pilotsService.getCertifications(user.orgId, id);
  }

  @Post(':id/certifications')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add a certification to a pilot' })
  addCertification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CreateCertificationDto,
  ) {
    return this.pilotsService.addCertification(user.orgId, id, dto);
  }

  @Delete(':id/certifications/:certId')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a pilot certification' })
  deleteCertification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('certId') certId: string,
  ) {
    return this.pilotsService.deleteCertification(user.orgId, id, certId);
  }
}
