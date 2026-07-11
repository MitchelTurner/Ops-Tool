import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, AuthorizationStatus, FlightType, Prisma, UserRole } from '@prisma/client';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import {
  DEFAULT_POST_FLIGHT_CHECKLIST,
  DEFAULT_PRE_FLIGHT_CHECKLIST,
} from '../common/utils/checklist.defaults';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { AmendFlightLogDto, CreateFlightLogDto, SoftDeleteFlightDto } from './flights.dto';

@Injectable()
export class FlightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async list(
    orgId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      aircraftId?: string;
      pilotId?: string;
      page?: number;
      pageSize?: number;
      includeDeleted?: boolean;
    },
  ) {
    const page = Math.max(1, Number(filters.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(filters.pageSize) || 20));
    const where: Prisma.FlightLogWhereInput = {
      orgId,
      aircraftId: filters.aircraftId || undefined,
      pilotId: filters.pilotId || undefined,
      deletedAt: filters.includeDeleted ? undefined : null,
      date:
        filters.startDate || filters.endDate
          ? {
              gte: filters.startDate ? new Date(filters.startDate) : undefined,
              lte: filters.endDate ? new Date(filters.endDate) : undefined,
            }
          : undefined,
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.flightLog.count({ where }),
      this.prisma.flightLog.findMany({
        where,
        include: {
          aircraft: true,
          pilot: true,
          authorization: true,
        },
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getById(orgId: string, id: string) {
    const flight = await this.prisma.flightLog.findFirst({
      where: { id, orgId },
      include: {
        aircraft: true,
        pilot: true,
        authorization: true,
        incidents: true,
      },
    });

    if (!flight) {
      throw new NotFoundException('Flight log not found.');
    }

    return flight;
  }

  async create(orgId: string, userId: string, dto: CreateFlightLogDto) {
    await this.ensureAircraft(orgId, dto.aircraftId);
    if (dto.pilotId) await this.ensurePilot(orgId, dto.pilotId);
    if (dto.authorizationId) {
      await this.ensureAuthorization(orgId, dto.authorizationId, new Date(dto.date), dto.maxAltitude);
    } else if (dto.flightType === FlightType.PART_108_BVLOS || dto.flightType === FlightType.WAIVER || dto.flightType === FlightType.COA) {
      throw new BadRequestException(
        'authorizationId is required for Part 108 / waiver / COA flights.',
      );
    }

    this.assertChecklist(dto.preFlightChecklist, 'pre-flight');
    this.assertChecklist(dto.postFlightChecklist, 'post-flight');

    const preFlightChecklist = JSON.parse(
      JSON.stringify(
        dto.preFlightChecklist ??
          DEFAULT_PRE_FLIGHT_CHECKLIST.map((item) => ({ ...item, checked: false })),
      ),
    ) as Prisma.InputJsonValue;
    const postFlightChecklist = JSON.parse(
      JSON.stringify(
        dto.postFlightChecklist ??
          DEFAULT_POST_FLIGHT_CHECKLIST.map((item) => ({ ...item, checked: false })),
      ),
    ) as Prisma.InputJsonValue;

    const flight = await this.prisma.flightLog.create({
      data: {
        orgId,
        aircraftId: dto.aircraftId,
        pilotId: dto.pilotId || null,
        authorizationId: dto.authorizationId || null,
        date: new Date(dto.date),
        location: dto.location,
        flightType: dto.flightType,
        duration: dto.duration,
        distance: dto.distance,
        maxAltitude: dto.maxAltitude,
        purpose: dto.purpose,
        notes: dto.notes,
        incidentReport: dto.incidentReport,
        remoteIdBroadcasting: dto.remoteIdBroadcasting ?? false,
        weatherConditions: dto.weatherConditions,
        preFlightChecklist,
        postFlightChecklist,
      },
      include: { aircraft: true, pilot: true, authorization: true },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.CREATE,
      entityType: 'FlightLog',
      entityId: flight.id,
      summary: `Created flight log for ${flight.aircraft.registrationNumber} on ${flight.date.toISOString()}`,
    });

    return flight;
  }

  async amend(orgId: string, userId: string, id: string, dto: AmendFlightLogDto) {
    const flight = await this.getById(orgId, id);
    if (flight.deletedAt) {
      throw new BadRequestException('Cannot amend a soft-deleted flight log.');
    }

    const stamp = new Date().toISOString();
    const amendmentLine = `[${stamp}] ${dto.amendment.trim()}`;
    const amendments = flight.amendments
      ? `${flight.amendments}\n${amendmentLine}`
      : amendmentLine;

    const updated = await this.prisma.flightLog.update({
      where: { id },
      data: { amendments },
      include: { aircraft: true, pilot: true, authorization: true },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.AMEND,
      entityType: 'FlightLog',
      entityId: id,
      summary: `Amended flight log`,
      metadata: { amendment: dto.amendment },
    });

    return updated;
  }

  async softDelete(
    orgId: string,
    userId: string,
    role: UserRole,
    id: string,
    dto: SoftDeleteFlightDto,
  ) {
    if (role !== UserRole.OWNER) {
      throw new ForbiddenException('Only the organization OWNER can soft-delete flight logs.');
    }
    const flight = await this.getById(orgId, id);
    if (flight.deletedAt) {
      throw new BadRequestException('Flight log is already soft-deleted.');
    }

    const updated = await this.prisma.flightLog.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedReason: dto.reason,
      },
    });

    await this.auditLog.create({
      orgId,
      userId,
      action: AuditAction.SOFT_DELETE,
      entityType: 'FlightLog',
      entityId: id,
      summary: `Soft-deleted flight log: ${dto.reason}`,
    });

    return updated;
  }

  getChecklistDefaults() {
    return {
      preFlight: DEFAULT_PRE_FLIGHT_CHECKLIST,
      postFlight: DEFAULT_POST_FLIGHT_CHECKLIST,
    };
  }

  async importCsv(
    orgId: string,
    userId: string,
    file: Express.Multer.File,
    payload: {
      aircraftId?: string;
      pilotId?: string;
      flightType?: FlightType;
      purpose?: string;
      location?: string;
      authorizationId?: string;
    },
  ) {
    if (!file) {
      throw new BadRequestException('A CSV file is required.');
    }
    if (!payload.aircraftId) {
      throw new BadRequestException('aircraftId is required for CSV import.');
    }

    await this.ensureAircraft(orgId, payload.aircraftId);
    if (payload.pilotId) await this.ensurePilot(orgId, payload.pilotId);
    if (payload.authorizationId) {
      await this.ensureAuthorization(orgId, payload.authorizationId, new Date());
    }

    const rows = await this.parseCsv(file.buffer);
    const errors: Array<{ row: number; reason: string }> = [];
    const createData: Prisma.FlightLogCreateManyInput[] = [];
    const seenKeys = new Set<string>();

    rows.forEach((row, index) => {
      const mapped = this.mapCsvRow(row, payload);
      if (!mapped.ok) {
        errors.push({ row: index + 2, reason: mapped.reason });
        return;
      }

      const dateValue = mapped.data.date instanceof Date ? mapped.data.date : new Date(mapped.data.date);
      const dedupeKey = `${dateValue.toISOString()}|${mapped.data.duration}|${mapped.data.location}`;
      if (seenKeys.has(dedupeKey)) {
        errors.push({ row: index + 2, reason: 'Duplicate row within import file.' });
        return;
      }
      seenKeys.add(dedupeKey);

      createData.push({
        ...mapped.data,
        orgId,
        aircraftId: payload.aircraftId!,
        pilotId: payload.pilotId || null,
        authorizationId: payload.authorizationId || null,
      });
    });

    let imported = 0;
    if (createData.length) {
      const result = await this.prisma.flightLog.createMany({ data: createData });
      imported = result.count;
      await this.auditLog.create({
        orgId,
        userId,
        action: AuditAction.CREATE,
        entityType: 'FlightLog',
        summary: `Imported ${imported} flight logs from CSV`,
        metadata: { imported, errors: errors.length },
      });
    }

    if (!imported && errors.length) {
      throw new BadRequestException({
        message: 'No valid flight rows were imported.',
        errors,
      });
    }

    return { imported, skipped: errors.length, errors };
  }

  private assertChecklist(
    items: Array<{ id: string; label: string; required: boolean; checked: boolean }> | undefined,
    label: string,
  ) {
    if (!items) return;
    const missing = items.filter((item) => item.required && !item.checked);
    if (missing.length) {
      throw new BadRequestException(
        `Required ${label} checklist items incomplete: ${missing.map((item) => item.label).join(', ')}`,
      );
    }
  }

  private async parseCsv(buffer: Buffer): Promise<Record<string, string>[]> {
    const rows: Record<string, string>[] = [];

    await new Promise<void>((resolve, reject) => {
      Readable.from(buffer)
        .pipe(csvParser())
        .on('data', (data) => rows.push(data))
        .on('end', () => resolve())
        .on('error', (error) => reject(error));
    });

    return rows;
  }

  private mapCsvRow(
    row: Record<string, string>,
    payload: { flightType?: FlightType; purpose?: string; location?: string },
  ):
    | { ok: true; data: Omit<Prisma.FlightLogCreateManyInput, 'orgId' | 'aircraftId' | 'pilotId' | 'authorizationId'> }
    | { ok: false; reason: string } {
    const dateValue = this.pickColumn(row, [
      'Date/Time',
      'Date',
      'Timestamp',
      'Flight Start Time',
      'Start Time',
    ]);
    const durationSeconds = Number(
      this.pickColumn(row, [
        'Total Time(s)',
        'Flight Time(s)',
        'Total Flight Time(s)',
        'Duration(s)',
        'Flight Duration(s)',
      ]) || 0,
    );

    if (!dateValue) return { ok: false, reason: 'Missing date/time column.' };
    if (!durationSeconds) return { ok: false, reason: 'Missing or zero duration.' };

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return { ok: false, reason: `Invalid date: ${dateValue}` };

    const distanceMeters = Number(
      this.pickColumn(row, ['Distance(m)', 'Total Distance(m)', 'Flight Distance(m)']) || 0,
    );
    const maxAltitude = Number(
      this.pickColumn(row, ['Max Height(m)', 'Max Altitude(m)', 'Highest Altitude(m)']) || 0,
    );
    const location =
      payload.location || this.pickColumn(row, ['Location', 'Area', 'Mission']) || 'Imported Flight';

    return {
      ok: true,
      data: {
        date,
        location,
        flightType: payload.flightType || FlightType.PART_107,
        duration: Math.max(1, Math.ceil(durationSeconds / 60)),
        distance: distanceMeters ? Number((distanceMeters / 1000).toFixed(2)) : null,
        maxAltitude: maxAltitude || null,
        purpose: payload.purpose || 'Imported from CSV',
        notes: `Imported telemetry from CSV row (${this.pickColumn(row, ['Aircraft Name', 'Model']) || 'Unknown aircraft'})`,
        incidentReport: null,
        remoteIdBroadcasting: true,
        weatherConditions: this.pickColumn(row, ['Weather', 'Conditions']) || null,
      },
    };
  }

  private pickColumn(row: Record<string, string>, candidates: string[]) {
    const normalizedEntries = Object.entries(row).map(
      ([key, value]) => [this.normalizeKey(key), value] as const,
    );
    for (const candidate of candidates) {
      const found = normalizedEntries.find(([key]) => key === this.normalizeKey(candidate));
      if (found?.[1]) return found[1];
    }
    return undefined;
  }

  private normalizeKey(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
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

  private async ensureAuthorization(
    orgId: string,
    authorizationId: string,
    at: Date,
    maxAltitude?: number,
  ) {
    const authorization = await this.prisma.authorization.findFirst({
      where: { id: authorizationId, orgId },
    });
    if (!authorization) throw new NotFoundException('Authorization not found.');
    if (authorization.status !== AuthorizationStatus.ACTIVE) {
      throw new BadRequestException('Authorization is not active.');
    }
    if (authorization.effectiveAt > at) {
      throw new BadRequestException('Authorization is not yet effective for this flight date.');
    }
    if (authorization.expiresAt && authorization.expiresAt < at) {
      throw new BadRequestException('Authorization is expired for this flight date.');
    }
    if (
      maxAltitude != null &&
      authorization.maxAltitudeFt != null &&
      maxAltitude * 3.28084 > authorization.maxAltitudeFt
    ) {
      throw new BadRequestException(
        `Flight max altitude exceeds authorization limit of ${authorization.maxAltitudeFt} ft.`,
      );
    }
  }
}
