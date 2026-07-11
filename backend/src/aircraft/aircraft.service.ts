import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAircraftDto, CreateEquipageDto, UpdateAircraftDto } from './aircraft.dto';

@Injectable()
export class AircraftService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  list(orgId: string) {
    return this.prisma.aircraft.findMany({
      where: { orgId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        equipage: true,
        _count: {
          select: { flightLogs: true, maintenanceRecords: true },
        },
      },
    });
  }

  async getById(orgId: string, id: string) {
    const aircraft = await this.prisma.aircraft.findFirst({
      where: { id, orgId, deletedAt: null },
      include: {
        equipage: { orderBy: { type: 'asc' } },
        flightLogs: {
          where: { deletedAt: null },
          take: 10,
          orderBy: { date: 'desc' },
          include: { pilot: true, authorization: true },
        },
        maintenanceRecords: { take: 10, orderBy: { performedAt: 'desc' } },
      },
    });

    if (!aircraft) {
      throw new NotFoundException('Aircraft not found.');
    }

    return aircraft;
  }

  async create(orgId: string, userId: string, dto: CreateAircraftDto) {
    try {
      const aircraft = await this.prisma.aircraft.create({
        data: {
          ...dto,
          orgId,
          purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : undefined,
        },
        include: { equipage: true },
      });
      await this.auditLog.create({
        orgId,
        userId,
        action: AuditAction.CREATE,
        entityType: 'Aircraft',
        entityId: aircraft.id,
        summary: `Added aircraft ${aircraft.registrationNumber}`,
      });
      return aircraft;
    } catch (error) {
      return this.rethrowUnique(error);
    }
  }

  async update(orgId: string, userId: string, id: string, dto: UpdateAircraftDto) {
    await this.getById(orgId, id);
    try {
      const aircraft = await this.prisma.aircraft.update({
        where: { id },
        data: {
          ...dto,
          purchaseDate:
            dto.purchaseDate ? new Date(dto.purchaseDate) : dto.purchaseDate === undefined ? undefined : null,
        },
        include: { equipage: true },
      });
      await this.auditLog.create({
        orgId,
        userId,
        action: AuditAction.UPDATE,
        entityType: 'Aircraft',
        entityId: id,
        summary: `Updated aircraft ${aircraft.registrationNumber}`,
      });
      return aircraft;
    } catch (error) {
      return this.rethrowUnique(error);
    }
  }

  async delete(orgId: string, userId: string, id: string) {
    const aircraft = await this.getById(orgId, id);
    await this.prisma.aircraft.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'RETIRED' },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.SOFT_DELETE,
      entityType: 'Aircraft',
      entityId: id,
      summary: `Soft-deleted aircraft ${aircraft.registrationNumber}`,
    });
    return { success: true };
  }

  async addEquipage(orgId: string, userId: string, aircraftId: string, dto: CreateEquipageDto) {
    await this.getById(orgId, aircraftId);
    const equipage = await this.prisma.aircraftEquipage.create({
      data: {
        aircraftId,
        type: dto.type,
        name: dto.name,
        serialNumber: dto.serialNumber,
        manufacturer: dto.manufacturer,
        installedAt: dto.installedAt ? new Date(dto.installedAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        notes: dto.notes,
      },
    });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.CREATE,
      entityType: 'AircraftEquipage',
      entityId: equipage.id,
      summary: `Added equipage ${equipage.name} to aircraft`,
    });
    return equipage;
  }

  async deleteEquipage(orgId: string, userId: string, aircraftId: string, equipageId: string) {
    await this.getById(orgId, aircraftId);
    const equipage = await this.prisma.aircraftEquipage.findFirst({
      where: { id: equipageId, aircraftId },
    });
    if (!equipage) throw new NotFoundException('Equipage not found.');
    await this.prisma.aircraftEquipage.delete({ where: { id: equipageId } });
    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.DELETE,
      entityType: 'AircraftEquipage',
      entityId: equipageId,
      summary: `Removed equipage ${equipage.name}`,
    });
    return { success: true };
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Aircraft serial number or registration already exists in this organization.');
    }
    throw error;
  }
}
