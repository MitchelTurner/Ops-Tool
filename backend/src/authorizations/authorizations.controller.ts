import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { CreateAuthorizationDto, UpdateAuthorizationDto } from './authorizations.dto';
import { AuthorizationsService } from './authorizations.service';

@ApiTags('authorizations')
@ApiBearerAuth()
@Controller('authorizations')
export class AuthorizationsController {
  constructor(private readonly authorizationsService: AuthorizationsService) {}

  @Get()
  @ApiOperation({ summary: 'List authorizations (waivers, COAs, Part 108)' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.authorizationsService.list(user.orgId);
  }

  @Get('active')
  @ApiOperation({ summary: 'List currently active authorizations' })
  listActive(@CurrentUser() user: AuthenticatedUser) {
    return this.authorizationsService.listActive(user.orgId);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create an authorization record' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAuthorizationDto) {
    return this.authorizationsService.create(user.orgId, user.sub, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an authorization' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.authorizationsService.getById(user.orgId, id);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update an authorization' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateAuthorizationDto,
  ) {
    return this.authorizationsService.update(user.orgId, user.sub, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete an unused authorization' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.authorizationsService.delete(user.orgId, user.sub, id);
  }
}
