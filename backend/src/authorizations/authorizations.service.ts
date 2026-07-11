import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuthorizationStatus } from '@prisma/client';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuthorizationDto, UpdateAuthorizationDto } from './authorizations.dto';

@Injectable()
export class AuthorizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  list(orgId: string) {
    return this.prisma.authorization.findMany({
      where: { orgId },
      include: { document: true, _count: { select: { flightLogs: true } } },
      orderBy: [{ status: 'asc' }, { expiresAt: 'asc' }],
    });
  }

  listActive(orgId: string, at = new Date()) {
    return this.prisma.authorization.findMany({
      where: {
        orgId,
        status: AuthorizationStatus.ACTIVE,
        effectiveAt: { lte: at },
        OR: [{ expiresAt: null }, { expiresAt: { gte: at } }],
      },
      orderBy: { expiresAt: 'asc' },
    });
  }

  async getById(orgId: string, id: string) {
    const authorization = await this.prisma.authorization.findFirst({
      where: { id, orgId },
      include: {
        document: true,
        flightLogs: {
          where: { deletedAt: null },
          take: 20,
          orderBy: { date: 'desc' },
          include: { aircraft: true, pilot: true },
        },
      },
    });
    if (!authorization) throw new NotFoundException('Authorization not found.');
    return authorization;
  }

  async create(orgId: string, userId: string, dto: CreateAuthorizationDto) {
    if (dto.documentId) await this.ensureDocument(orgId, dto.documentId);
    const authorization = await this.prisma.authorization.create({
      data: {
        orgId,
        type: dto.type,
        status: dto.status || AuthorizationStatus.ACTIVE,
        approvalNumber: dto.approvalNumber,
        title: dto.title,
        description: dto.description,
        geographicBounds: dto.geographicBounds,
        maxAltitudeFt: dto.maxAltitudeFt,
        conditions: dto.conditions,
        effectiveAt: new Date(dto.effectiveAt),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        documentId: dto.documentId || null,
      },
      include: { document: true },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.CREATE,
      entityType: 'Authorization',
      entityId: authorization.id,
      summary: `Created authorization ${authorization.approvalNumber}`,
    });
    return authorization;
  }

  async update(orgId: string, userId: string, id: string, dto: UpdateAuthorizationDto) {
    await this.getById(orgId, id);
    if (dto.documentId) await this.ensureDocument(orgId, dto.documentId);
    const authorization = await this.prisma.authorization.update({
      where: { id },
      data: {
        type: dto.type,
        status: dto.status,
        approvalNumber: dto.approvalNumber,
        title: dto.title,
        description: dto.description,
        geographicBounds: dto.geographicBounds,
        maxAltitudeFt: dto.maxAltitudeFt,
        conditions: dto.conditions,
        effectiveAt: dto.effectiveAt ? new Date(dto.effectiveAt) : undefined,
        expiresAt:
          dto.expiresAt === undefined ? undefined : dto.expiresAt ? new Date(dto.expiresAt) : null,
        documentId: dto.documentId === undefined ? undefined : dto.documentId || null,
      },
      include: { document: true },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Authorization',
      entityId: id,
      summary: `Updated authorization ${authorization.approvalNumber}`,
    });
    return authorization;
  }

  async delete(orgId: string, userId: string, id: string) {
    const authorization = await this.getById(orgId, id);
    const linked = await this.prisma.flightLog.count({
      where: { authorizationId: id, deletedAt: null },
    });
    if (linked > 0) {
      throw new BadRequestException(
        'Cannot delete an authorization linked to flight logs. Mark it expired or revoked instead.',
      );
    }
    await this.prisma.authorization.delete({ where: { id } });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.DELETE,
      entityType: 'Authorization',
      entityId: id,
      summary: `Deleted authorization ${authorization.approvalNumber}`,
    });
    return { success: true };
  }

  private async ensureDocument(orgId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({ where: { id: documentId, orgId } });
    if (!document) throw new NotFoundException('Linked document not found.');
  }
}
