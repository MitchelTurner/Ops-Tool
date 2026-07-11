import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FlightType } from '@prisma/client';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFlightLogDto, UpdateFlightLogDto } from './flights.dto';

@Injectable()
export class FlightsService {
  constructor(private readonly prisma: PrismaService) {}

  list(
    orgId: string,
    filters: { startDate?: string; endDate?: string; aircraftId?: string; pilotId?: string },
  ) {
    return this.prisma.flightLog.findMany({
      where: {
        orgId,
        aircraftId: filters.aircraftId,
        pilotId: filters.pilotId,
        date:
          filters.startDate || filters.endDate
            ? {
                gte: filters.startDate ? new Date(filters.startDate) : undefined,
                lte: filters.endDate ? new Date(filters.endDate) : undefined,
              }
            : undefined,
      },
      include: {
        aircraft: true,
        pilot: true,
      },
      orderBy: { date: 'desc' },
    });
  }

  async getById(orgId: string, id: string) {
    const flight = await this.prisma.flightLog.findFirst({
      where: { id, orgId },
      include: { aircraft: true, pilot: true },
    });

    if (!flight) {
      throw new NotFoundException('Flight log not found.');
    }

    return flight;
  }

  async create(orgId: string, dto: CreateFlightLogDto) {
    await this.ensureAircraft(orgId, dto.aircraftId);
    if (dto.pilotId) await this.ensurePilot(orgId, dto.pilotId);

    return this.prisma.flightLog.create({
      data: {
        ...dto,
        orgId,
        pilotId: dto.pilotId || null,
        date: new Date(dto.date),
      },
      include: { aircraft: true, pilot: true },
    });
  }

  async update(orgId: string, id: string, dto: UpdateFlightLogDto) {
    await this.getById(orgId, id);
    if (dto.aircraftId) await this.ensureAircraft(orgId, dto.aircraftId);
    if (dto.pilotId) await this.ensurePilot(orgId, dto.pilotId);

    return this.prisma.flightLog.update({
      where: { id },
      data: {
        ...dto,
        pilotId: dto.pilotId === undefined ? undefined : dto.pilotId || null,
        date: dto.date ? new Date(dto.date) : undefined,
      },
      include: { aircraft: true, pilot: true },
    });
  }

  async delete(orgId: string, id: string) {
    await this.getById(orgId, id);
    await this.prisma.flightLog.delete({ where: { id } });
    return { success: true };
  }

  async importCsv(
    orgId: string,
    file: Express.Multer.File,
    payload: { aircraftId?: string; pilotId?: string; flightType?: FlightType; purpose?: string; location?: string },
  ) {
    if (!file) {
      throw new BadRequestException('A CSV file is required.');
    }
    if (!payload.aircraftId) {
      throw new BadRequestException('aircraftId is required for CSV import.');
    }

    await this.ensureAircraft(orgId, payload.aircraftId);
    if (payload.pilotId) await this.ensurePilot(orgId, payload.pilotId);

    const rows = await this.parseCsv(file.buffer);
    const createData = rows
      .map((row) => this.mapCsvRow(row, payload))
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .map((row) => ({
        ...row,
        orgId,
        aircraftId: payload.aircraftId!,
        pilotId: payload.pilotId || null,
      }));

    if (!createData.length) {
      throw new BadRequestException('No valid flight rows were found in the CSV file.');
    }

    await this.prisma.flightLog.createMany({ data: createData });
    return { imported: createData.length };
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
  ) {
    const dateValue = this.pickColumn(row, ['Date/Time', 'Date', 'Timestamp', 'Flight Start Time', 'Start Time']);
    const durationSeconds = Number(
      this.pickColumn(row, [
        'Total Time(s)',
        'Flight Time(s)',
        'Total Flight Time(s)',
        'Duration(s)',
        'Flight Duration(s)',
      ]) || 0,
    );

    if (!dateValue || !durationSeconds) {
      return null;
    }

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    const distanceMeters = Number(this.pickColumn(row, ['Distance(m)', 'Total Distance(m)', 'Flight Distance(m)']) || 0);
    const maxAltitude = Number(this.pickColumn(row, ['Max Height(m)', 'Max Altitude(m)', 'Highest Altitude(m)']) || 0);
    const location =
      payload.location || this.pickColumn(row, ['Location', 'Area', 'Mission']) || 'Imported Flight';

    return {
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
    };
  }

  private pickColumn(row: Record<string, string>, candidates: string[]) {
    const normalizedEntries = Object.entries(row).map(([key, value]) => [this.normalizeKey(key), value] as const);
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
    const aircraft = await this.prisma.aircraft.findFirst({ where: { id: aircraftId, orgId } });
    if (!aircraft) throw new NotFoundException('Aircraft not found.');
  }

  private async ensurePilot(orgId: string, pilotId: string) {
    const pilot = await this.prisma.pilot.findFirst({ where: { id: pilotId, orgId } });
    if (!pilot) throw new NotFoundException('Pilot not found.');
  }
}
