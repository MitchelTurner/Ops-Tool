import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCertificationDto, CreatePilotDto, UpdatePilotDto } from './pilots.dto';

@Injectable()
export class PilotsService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string) {
    return this.prisma.pilot.findMany({
      where: { orgId },
      include: {
        certifications: { orderBy: { expiresAt: 'asc' } },
        _count: { select: { flightLogs: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getById(orgId: string, id: string) {
    const pilot = await this.prisma.pilot.findFirst({
      where: { id, orgId },
      include: {
        certifications: { orderBy: { expiresAt: 'asc' } },
        flightLogs: { take: 10, orderBy: { date: 'desc' }, include: { aircraft: true } },
      },
    });
    if (!pilot) throw new NotFoundException('Pilot not found.');
    return pilot;
  }

  create(orgId: string, dto: CreatePilotDto) {
    return this.prisma.pilot.create({
      data: {
        orgId,
        name: dto.name,
        email: dto.email.toLowerCase(),
        phone: dto.phone,
        part107CertNumber: dto.part107CertNumber,
        part107ExpiresAt: dto.part107ExpiresAt ? new Date(dto.part107ExpiresAt) : undefined,
        medicalExpiresAt: dto.medicalExpiresAt ? new Date(dto.medicalExpiresAt) : undefined,
        trainingCompletedAt: dto.trainingCompletedAt ? new Date(dto.trainingCompletedAt) : undefined,
        recurrentTrainingDue: dto.recurrentTrainingDue ? new Date(dto.recurrentTrainingDue) : undefined,
        flightReviewDue: dto.flightReviewDue ? new Date(dto.flightReviewDue) : undefined,
        notes: dto.notes,
        status: dto.status,
      },
      include: { certifications: true },
    });
  }

  async update(orgId: string, id: string, dto: UpdatePilotDto) {
    await this.getById(orgId, id);
    return this.prisma.pilot.update({
      where: { id },
      data: this.mapPilotUpdate(dto),
      include: { certifications: true },
    });
  }

  async delete(orgId: string, id: string) {
    await this.getById(orgId, id);
    await this.prisma.pilot.delete({ where: { id } });
    return { success: true };
  }

  async getCertifications(orgId: string, id: string) {
    await this.getById(orgId, id);
    return this.prisma.pilotCertification.findMany({
      where: { pilotId: id },
      orderBy: { expiresAt: 'asc' },
    });
  }

  async addCertification(orgId: string, id: string, dto: CreateCertificationDto) {
    await this.getById(orgId, id);
    return this.prisma.pilotCertification.create({
      data: {
        pilotId: id,
        type: dto.type,
        certNumber: dto.certNumber,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        issuingBody: dto.issuingBody,
        documentUrl: dto.documentUrl,
      },
    });
  }

  async deleteCertification(orgId: string, pilotId: string, certificationId: string) {
    await this.getById(orgId, pilotId);
    const certification = await this.prisma.pilotCertification.findFirst({
      where: { id: certificationId, pilotId },
    });
    if (!certification) throw new NotFoundException('Certification not found.');
    await this.prisma.pilotCertification.delete({ where: { id: certificationId } });
    return { success: true };
  }

  private mapPilotUpdate(dto: UpdatePilotDto) {
    return {
      name: dto.name,
      email: dto.email?.toLowerCase(),
      phone: dto.phone,
      part107CertNumber: dto.part107CertNumber,
      part107ExpiresAt: dto.part107ExpiresAt ? new Date(dto.part107ExpiresAt) : dto.part107ExpiresAt === undefined ? undefined : null,
      medicalExpiresAt: dto.medicalExpiresAt ? new Date(dto.medicalExpiresAt) : dto.medicalExpiresAt === undefined ? undefined : null,
      trainingCompletedAt: dto.trainingCompletedAt ? new Date(dto.trainingCompletedAt) : dto.trainingCompletedAt === undefined ? undefined : null,
      recurrentTrainingDue: dto.recurrentTrainingDue ? new Date(dto.recurrentTrainingDue) : dto.recurrentTrainingDue === undefined ? undefined : null,
      flightReviewDue: dto.flightReviewDue ? new Date(dto.flightReviewDue) : dto.flightReviewDue === undefined ? undefined : null,
      notes: dto.notes,
      status: dto.status,
    };
  }
}
