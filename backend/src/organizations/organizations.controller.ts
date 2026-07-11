import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthenticatedUser } from '../common/interfaces/jwt-payload.interface';
import { InviteUserDto, UpdateMemberRoleDto, UpdateOrganizationDto } from './organizations.dto';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the current organization' })
  getMyOrg(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.getMyOrg(user.orgId);
  }

  @Patch('me')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update the current organization name' })
  updateOrg(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateOrganizationDto) {
    return this.organizationsService.updateOrg(user.orgId, user.sub, dto);
  }

  @Get('me/members')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List organization members' })
  listMembers(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.listMembers(user.orgId);
  }

  @Get('me/invites')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List organization invites' })
  listInvites(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.listInvites(user.orgId);
  }

  @Post('me/invites')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Invite a user to the organization' })
  invite(@CurrentUser() user: AuthenticatedUser, @Body() dto: InviteUserDto) {
    return this.organizationsService.inviteUser(user.orgId, user.sub, dto);
  }

  @Delete('me/invites/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Revoke an invite' })
  revokeInvite(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.organizationsService.revokeInvite(user.orgId, id, user.sub);
  }

  @Patch('me/members/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a member role' })
  updateMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(
      user.orgId,
      id,
      user.sub,
      user.role as UserRole,
      dto,
    );
  }

  @Delete('me/members/:id')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove a member' })
  removeMember(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.organizationsService.removeMember(user.orgId, id, user.sub);
  }

  @Get('me/audit-logs')
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'List recent audit logs' })
  listAuditLogs(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.listAuditLogs(user.orgId);
  }
}
