import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateOrganizationDto } from './organizations.dto';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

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
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    return organization;
  }

  async updateOrg(orgId: string, dto: UpdateOrganizationDto) {
    await this.getMyOrg(orgId);
    return this.prisma.organization.update({
      where: { id: orgId },
      data: dto,
    });
  }
}
