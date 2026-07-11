import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAircraftDto, UpdateAircraftDto } from './aircraft.dto';

@Injectable()
export class AircraftService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string) {
    return this.prisma.aircraft.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { flightLogs: true, maintenanceRecords: true },
        },
      },
    });
  }

  async getById(orgId: string, id: string) {
    const aircraft = await this.prisma.aircraft.findFirst({
      where: { id, orgId },
      include: {
        flightLogs: { take: 5, orderBy: { date: 'desc' } },
        maintenanceRecords: { take: 5, orderBy: { performedAt: 'desc' } },
      },
    });

    if (!aircraft) {
      throw new NotFoundException('Aircraft not found.');
    }

    return aircraft;
  }

  create(orgId: string, dto: CreateAircraftDto) {
    return this.prisma.aircraft.create({
      data: {
        ...dto,
        orgId,
        purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : undefined,
      },
    });
  }

  async update(orgId: string, id: string, dto: UpdateAircraftDto) {
    await this.getById(orgId, id);
    return this.prisma.aircraft.update({
      where: { id },
      data: {
        ...dto,
        purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : dto.purchaseDate === undefined ? undefined : null,
      },
    });
  }

  async delete(orgId: string, id: string) {
    await this.getById(orgId, id);
    await this.prisma.aircraft.delete({ where: { id } });
    return { success: true };
  }
}
