import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, IncidentStatus } from '@prisma/client';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIncidentDto, UpdateIncidentDto } from './incidents.dto';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  list(orgId: string) {
    return this.prisma.incident.findMany({
      where: { orgId },
      include: {
        aircraft: true,
        pilot: true,
        flightLog: { include: { aircraft: true } },
      },
      orderBy: { occurredAt: 'desc' },
    });
  }

  async getById(orgId: string, id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, orgId },
      include: {
        aircraft: true,
        pilot: true,
        flightLog: { include: { aircraft: true, pilot: true } },
      },
    });
    if (!incident) throw new NotFoundException('Incident not found.');
    return incident;
  }

  async create(orgId: string, userId: string, dto: CreateIncidentDto) {
    if (dto.flightLogId) await this.ensureFlight(orgId, dto.flightLogId);
    if (dto.aircraftId) await this.ensureAircraft(orgId, dto.aircraftId);
    if (dto.pilotId) await this.ensurePilot(orgId, dto.pilotId);

    const incident = await this.prisma.incident.create({
      data: {
        orgId,
        title: dto.title,
        description: dto.description,
        severity: dto.severity,
        occurredAt: new Date(dto.occurredAt),
        flightLogId: dto.flightLogId || null,
        aircraftId: dto.aircraftId || null,
        pilotId: dto.pilotId || null,
        correctiveActions: dto.correctiveActions,
      },
      include: { aircraft: true, pilot: true, flightLog: true },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.CREATE,
      entityType: 'Incident',
      entityId: incident.id,
      summary: `Reported incident: ${incident.title}`,
    });

    return incident;
  }

  async update(orgId: string, userId: string, id: string, dto: UpdateIncidentDto) {
    await this.getById(orgId, id);
    if (dto.flightLogId) await this.ensureFlight(orgId, dto.flightLogId);
    if (dto.aircraftId) await this.ensureAircraft(orgId, dto.aircraftId);
    if (dto.pilotId) await this.ensurePilot(orgId, dto.pilotId);

    const incident = await this.prisma.incident.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        severity: dto.severity,
        status: dto.status,
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
        resolvedAt:
          dto.resolvedAt === undefined
            ? dto.status === IncidentStatus.CLOSED
              ? new Date()
              : undefined
            : dto.resolvedAt
              ? new Date(dto.resolvedAt)
              : null,
        flightLogId: dto.flightLogId === undefined ? undefined : dto.flightLogId || null,
        aircraftId: dto.aircraftId === undefined ? undefined : dto.aircraftId || null,
        pilotId: dto.pilotId === undefined ? undefined : dto.pilotId || null,
        correctiveActions: dto.correctiveActions,
      },
      include: { aircraft: true, pilot: true, flightLog: true },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.UPDATE,
      entityType: 'Incident',
      entityId: id,
      summary: `Updated incident: ${incident.title}`,
    });

    return incident;
  }

  async delete(orgId: string, userId: string, id: string) {
    const incident = await this.getById(orgId, id);
    await this.prisma.incident.delete({ where: { id } });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.DELETE,
      entityType: 'Incident',
      entityId: id,
      summary: `Deleted incident: ${incident.title}`,
    });
    return { success: true };
  }

  private async ensureFlight(orgId: string, flightLogId: string) {
    const flight = await this.prisma.flightLog.findFirst({
      where: { id: flightLogId, orgId, deletedAt: null },
    });
    if (!flight) throw new NotFoundException('Flight log not found.');
  }

  private async ensureAircraft(orgId: string, aircraftId: string) {
    const aircraft = await this.prisma.aircraft.findFirst({
      where: { id: aircraftId, orgId, deletedAt: null },
    });
    if (!aircraft) throw new NotFoundException('Aircraft not found.');
  }

  private async ensurePilot(orgId: string, pilotId: string) {
    const pilot = await this.prisma.pilot.findFirst({ where: { id: pilotId, orgId } });
    if (!pilot) throw new NotFoundException('Pilot not found.');
  }
}
