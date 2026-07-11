import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, UserRole } from '@prisma/client';
import { createHash, randomBytes } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { InviteUserDto, UpdateMemberRoleDto, UpdateOrganizationDto } from './organizations.dto';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly configService: ConfigService,
  ) {}

  async getMyOrg(orgId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        _count: {
          select: {
            users: true,
            aircraft: true,
            flightLogs: true,
            pilots: true,
            documents: true,
            authorizations: true,
            incidents: true,
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    return organization;
  }

  async updateOrg(orgId: string, userId: string, dto: UpdateOrganizationDto) {
    await this.getMyOrg(orgId);
    const organization = await this.prisma.organization.update({
      where: { id: orgId },
      data: { name: dto.name },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Organization',
      entityId: orgId,
      summary: `Organization updated`,
      metadata: dto as object,
    });
    return organization;
  }

  listMembers(orgId: string) {
    return this.prisma.user.findMany({
      where: { orgId },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
    });
  }

  listInvites(orgId: string) {
    return this.prisma.orgInvite.findMany({
      where: { orgId },
      include: { invitedBy: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async inviteUser(orgId: string, invitedById: string, dto: InviteUserDto) {
    if (dto.role === UserRole.OWNER) {
      throw new BadRequestException('Cannot invite another OWNER. Transfer ownership separately.');
    }

    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      if (existing.orgId === orgId) {
        throw new ConflictException('User is already a member of this organization.');
      }
      throw new ConflictException('An account with that email already exists in another organization.');
    }

    const pending = await this.prisma.orgInvite.findFirst({
      where: { orgId, email: dto.email.toLowerCase(), status: 'PENDING', expiresAt: { gt: new Date() } },
    });
    if (pending) {
      throw new ConflictException('A pending invite already exists for that email.');
    }

    const rawToken = randomBytes(32).toString('hex');
    const invite = await this.prisma.orgInvite.create({
      data: {
        orgId,
        email: dto.email.toLowerCase(),
        role: dto.role,
        tokenHash: createHash('sha256').update(rawToken).digest('hex'),
        invitedById,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.auditLog.create({
      orgId,
      userId: invitedById,
      action: AuditAction.INVITE,
      entityType: 'OrgInvite',
      entityId: invite.id,
      summary: `Invited ${dto.email} as ${dto.role}`,
    });

    const frontendUrl = this.configService.get('FRONTEND_URL', 'http://localhost:5173');
    return {
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        status: invite.status,
        expiresAt: invite.expiresAt,
      },
      inviteUrl: `${frontendUrl}/accept-invite?token=${rawToken}`,
      token: rawToken,
    };
  }

  async revokeInvite(orgId: string, inviteId: string, userId: string) {
    const invite = await this.prisma.orgInvite.findFirst({ where: { id: inviteId, orgId } });
    if (!invite) throw new NotFoundException('Invite not found.');
    const updated = await this.prisma.orgInvite.update({
      where: { id: inviteId },
      data: { status: 'REVOKED' },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.UPDATE,
      entityType: 'OrgInvite',
      entityId: inviteId,
      summary: `Revoked invite for ${invite.email}`,
    });
    return updated;
  }

  async updateMemberRole(orgId: string, memberId: string, actorId: string, actorRole: UserRole, dto: UpdateMemberRoleDto) {
    const member = await this.prisma.user.findFirst({ where: { id: memberId, orgId } });
    if (!member) throw new NotFoundException('Member not found.');
    if (member.role === UserRole.OWNER) {
      throw new ForbiddenException('Cannot change the OWNER role.');
    }
    if (dto.role === UserRole.OWNER && actorRole !== UserRole.OWNER) {
      throw new ForbiddenException('Only the OWNER can promote to OWNER.');
    }
    if (member.id === actorId) {
      throw new BadRequestException('Cannot change your own role.');
    }

    const updated = await this.prisma.user.update({
      where: { id: memberId },
      data: { role: dto.role },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    await this.auditLog.create({
      orgId,
      userId: actorId,
      action: AuditAction.UPDATE,
      entityType: 'User',
      entityId: memberId,
      summary: `Changed role of ${member.email} to ${dto.role}`,
    });

    return updated;
  }

  async removeMember(orgId: string, memberId: string, actorId: string) {
    const member = await this.prisma.user.findFirst({ where: { id: memberId, orgId } });
    if (!member) throw new NotFoundException('Member not found.');
    if (member.role === UserRole.OWNER) {
      throw new ForbiddenException('Cannot remove the OWNER.');
    }
    if (member.id === actorId) {
      throw new BadRequestException('Cannot remove yourself.');
    }

    await this.prisma.user.delete({ where: { id: memberId } });
    await this.auditLog.create({
      orgId,
      userId: actorId,
      action: AuditAction.DELETE,
      entityType: 'User',
      entityId: memberId,
      summary: `Removed member ${member.email}`,
    });
    return { success: true };
  }

  listAuditLogs(orgId: string) {
    return this.auditLog.list(orgId, 100);
  }
}
