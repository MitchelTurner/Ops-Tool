import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceDto, UpdateMaintenanceDto } from './maintenance.dto';

@Injectable()
export class MaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string) {
    return this.prisma.maintenanceRecord.findMany({
      where: { orgId },
      include: { aircraft: true },
      orderBy: [{ nextDueAt: 'asc' }, { performedAt: 'desc' }],
    });
  }

  async getById(orgId: string, id: string) {
    const record = await this.prisma.maintenanceRecord.findFirst({
      where: { id, orgId },
      include: { aircraft: true },
    });
    if (!record) throw new NotFoundException('Maintenance record not found.');
    return record;
  }

  async create(orgId: string, dto: CreateMaintenanceDto) {
    await this.ensureAircraft(orgId, dto.aircraftId);
    return this.prisma.maintenanceRecord.create({
      data: {
        ...dto,
        orgId,
        performedAt: new Date(dto.performedAt),
        nextDueAt: dto.nextDueAt ? new Date(dto.nextDueAt) : undefined,
      },
      include: { aircraft: true },
    });
  }

  async update(orgId: string, id: string, dto: UpdateMaintenanceDto) {
    await this.getById(orgId, id);
    if (dto.aircraftId) await this.ensureAircraft(orgId, dto.aircraftId);
    return this.prisma.maintenanceRecord.update({
      where: { id },
      data: {
        ...dto,
        performedAt: dto.performedAt ? new Date(dto.performedAt) : undefined,
        nextDueAt: dto.nextDueAt ? new Date(dto.nextDueAt) : dto.nextDueAt === undefined ? undefined : null,
      },
      include: { aircraft: true },
    });
  }

  async delete(orgId: string, id: string) {
    await this.getById(orgId, id);
    await this.prisma.maintenanceRecord.delete({ where: { id } });
    return { success: true };
  }

  private async ensureAircraft(orgId: string, aircraftId: string) {
    const aircraft = await this.prisma.aircraft.findFirst({ where: { id: aircraftId, orgId } });
    if (!aircraft) throw new NotFoundException('Aircraft not found.');
  }
}
