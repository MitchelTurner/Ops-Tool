import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import puppeteer from 'puppeteer';
import { PrismaService } from '../prisma/prisma.service';
import { AuditExportDto } from './audit.dto';
import { calculateDaysUntil } from '../common/utils/date.util';

type AuditOrganization = Prisma.OrganizationGetPayload<{
  include: {
    aircraft: true;
    pilots: { include: { certifications: true } };
    documents: true;
  };
}>;

type AuditFlightLog = Prisma.FlightLogGetPayload<{
  include: { aircraft: true; pilot: true };
}>;

type AuditMaintenanceRecord = Prisma.MaintenanceRecordGetPayload<{
  include: { aircraft: true };
}>;

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async exportAuditPackage(orgId: string, dto: AuditExportDto) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        aircraft: { orderBy: { registrationNumber: 'asc' } },
        pilots: { include: { certifications: true }, orderBy: { name: 'asc' } },
        documents: { orderBy: { expiresAt: 'asc' } },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    const [flightLogs, maintenanceRecords] = await Promise.all([
      dto.includeFlightLogs !== false
        ? this.prisma.flightLog.findMany({
            where: { orgId, date: { gte: startDate, lte: endDate } },
            include: { aircraft: true, pilot: true },
            orderBy: { date: 'desc' },
          })
        : Promise.resolve([]),
      dto.includeMaintenance !== false
        ? this.prisma.maintenanceRecord.findMany({
            where: { orgId, performedAt: { gte: startDate, lte: endDate } },
            include: { aircraft: true },
            orderBy: { performedAt: 'desc' },
          })
        : Promise.resolve([]),
    ]);

    const html = this.buildHtml({
      organization,
      flightLogs,
      maintenanceRecords,
      dto,
      startDate,
      endDate,
    });

    const browser = await puppeteer.launch({
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      return Buffer.from(
        await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '18mm', right: '12mm', bottom: '18mm', left: '12mm' },
        }),
      );
    } finally {
      await browser.close();
    }
  }

  private buildHtml({
    organization,
    flightLogs,
    maintenanceRecords,
    dto,
    startDate,
    endDate,
  }: {
    organization: AuditOrganization;
    flightLogs: AuditFlightLog[];
    maintenanceRecords: AuditMaintenanceRecord[];
    dto: AuditExportDto;
    startDate: Date;
    endDate: Date;
  }) {
    const fmt = (date?: Date | null) => (date ? new Date(date).toLocaleDateString() : '—');
    const badge = (date?: Date | null) => {
      const days = calculateDaysUntil(date);
      if (days === null) return '<span class="badge badge-muted">N/A</span>';
      if (days < 0) return `<span class="badge badge-danger">Expired ${Math.abs(days)}d</span>`;
      if (days <= 30) return `<span class="badge badge-danger">${days}d</span>`;
      if (days <= 60) return `<span class="badge badge-warning">${days}d</span>`;
      if (days <= 90) return `<span class="badge badge-caution">${days}d</span>`;
      return `<span class="badge badge-success">${days}d</span>`;
    };

    const flightRows = flightLogs.length
      ? flightLogs
          .map(
            (flight) => `
              <tr>
                <td>${fmt(flight.date)}</td>
                <td>${flight.aircraft.registrationNumber}</td>
                <td>${flight.pilot?.name || 'Unassigned'}</td>
                <td>${flight.location}</td>
                <td>${flight.flightType}</td>
                <td>${flight.duration} min</td>
                <td>${flight.distance ?? '—'} km</td>
                <td>${flight.maxAltitude ?? '—'} m</td>
                <td>${flight.purpose}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="9">No flight logs in selected period.</td></tr>';

    const maintenanceRows = maintenanceRecords.length
      ? maintenanceRecords
          .map(
            (record) => `
              <tr>
                <td>${fmt(record.performedAt)}</td>
                <td>${record.aircraft.registrationNumber}</td>
                <td>${record.type}</td>
                <td>${record.description}</td>
                <td>${record.performedBy}</td>
                <td>${fmt(record.nextDueAt)}</td>
                <td>${badge(record.nextDueAt)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="7">No maintenance activity in selected period.</td></tr>';

    const pilotRows = organization.pilots.length
      ? organization.pilots
          .map(
            (pilot) => `
              <tr>
                <td>${pilot.name}</td>
                <td>${pilot.email}</td>
                <td>${pilot.part107CertNumber || '—'}</td>
                <td>${fmt(pilot.part107ExpiresAt)}</td>
                <td>${badge(pilot.part107ExpiresAt)}</td>
                <td>${fmt(pilot.recurrentTrainingDue)}</td>
                <td>${badge(pilot.recurrentTrainingDue)}</td>
                <td>${pilot.status}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="8">No pilots on file.</td></tr>';

    const documentRows = organization.documents.length
      ? organization.documents
          .map(
            (document) => `
              <tr>
                <td>${document.category}</td>
                <td>${document.name}</td>
                <td>${document.mimeType || '—'}</td>
                <td>${fmt(document.expiresAt)}</td>
                <td>${badge(document.expiresAt)}</td>
                <td>${document.fileUrl}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="6">No documents on file.</td></tr>';

    const aircraftRows = organization.aircraft.length
      ? organization.aircraft
          .map(
            (aircraft) => `
              <tr>
                <td>${aircraft.registrationNumber}</td>
                <td>${aircraft.make} ${aircraft.model}</td>
                <td>${aircraft.serialNumber}</td>
                <td>${aircraft.nickname || '—'}</td>
                <td>${aircraft.status}</td>
                <td>${fmt(aircraft.purchaseDate)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="6">No aircraft on file.</td></tr>';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>FAA Audit Package</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; font-size: 12px; }
    h1, h2, h3 { margin: 0; }
    .cover { padding: 60px 30px; border: 2px solid #0f172a; min-height: 92vh; display:flex; flex-direction:column; justify-content:space-between; }
    .logo { width: 90px; height: 90px; border: 2px dashed #64748b; display:flex; align-items:center; justify-content:center; color:#64748b; font-weight:700; }
    .cover-title { text-transform: uppercase; letter-spacing: 0.18em; color: #0f172a; }
    .subtle { color:#475569; }
    .section { page-break-inside: avoid; margin-top: 24px; }
    .section h2 { background:#0f172a; color:#fff; padding:10px 12px; font-size: 14px; }
    .summary-grid { display:grid; grid-template-columns: repeat(4, 1fr); gap:12px; margin-top:16px; }
    .summary-card { border:1px solid #cbd5e1; padding:12px; border-radius:8px; background:#f8fafc; }
    table { width:100%; border-collapse: collapse; margin-top:12px; }
    th, td { border:1px solid #cbd5e1; padding:8px; text-align:left; vertical-align:top; }
    th { background:#e2e8f0; font-size:11px; text-transform:uppercase; }
    .badge { border-radius:9999px; padding:3px 8px; font-size:11px; font-weight:700; display:inline-block; }
    .badge-danger { background:#fee2e2; color:#b91c1c; }
    .badge-warning { background:#fef3c7; color:#b45309; }
    .badge-caution { background:#fef9c3; color:#854d0e; }
    .badge-success { background:#dcfce7; color:#166534; }
    .badge-muted { background:#e5e7eb; color:#4b5563; }
    .footer-note { margin-top: 18px; color:#475569; font-style: italic; }
  </style>
</head>
<body>
  <section class="cover">
    <div>
      <div class="logo">LOGO</div>
      <p class="cover-title">FAA Compliance Audit Package</p>
      <h1 style="margin-top:18px; font-size:30px;">${organization.name}</h1>
      <p class="subtle" style="margin-top:16px; font-size:15px;">Prepared for operational readiness, internal QA, and regulatory review.</p>
    </div>
    <div>
      <p><strong>Report period:</strong> ${fmt(startDate)} - ${fmt(endDate)}</p>
      <p><strong>Generated:</strong> ${fmt(new Date())}</p>
      <p><strong>Plan:</strong> ${organization.plan}</p>
    </div>
  </section>

  <section class="section">
    <h2>Organization Summary</h2>
    <div class="summary-grid">
      <div class="summary-card"><strong>Aircraft</strong><br/>${organization.aircraft.length}</div>
      <div class="summary-card"><strong>Pilots</strong><br/>${organization.pilots.length}</div>
      <div class="summary-card"><strong>Documents</strong><br/>${organization.documents.length}</div>
      <div class="summary-card"><strong>Flights in Period</strong><br/>${flightLogs.length}</div>
    </div>
    <p class="footer-note">Items with near-term expiration or overdue status are color-coded for rapid review.</p>
  </section>

  <section class="section">
    <h2>Aircraft Registry</h2>
    <table>
      <thead><tr><th>FAA Registration</th><th>Aircraft</th><th>Serial Number</th><th>Nickname</th><th>Status</th><th>Purchase Date</th></tr></thead>
      <tbody>${aircraftRows}</tbody>
    </table>
  </section>

  ${dto.includeFlightLogs === false ? '' : `<section class="section"><h2>Flight Logs</h2><table><thead><tr><th>Date</th><th>Aircraft</th><th>Pilot</th><th>Location</th><th>Type</th><th>Duration</th><th>Distance</th><th>Max Altitude</th><th>Purpose</th></tr></thead><tbody>${flightRows}</tbody></table></section>`}

  ${dto.includeMaintenance === false ? '' : `<section class="section"><h2>Maintenance Records</h2><table><thead><tr><th>Performed</th><th>Aircraft</th><th>Type</th><th>Description</th><th>Performed By</th><th>Next Due</th><th>Status</th></tr></thead><tbody>${maintenanceRows}</tbody></table></section>`}

  ${dto.includePilots === false ? '' : `<section class="section"><h2>Pilot Currency Status</h2><table><thead><tr><th>Pilot</th><th>Email</th><th>Part 107 Cert</th><th>Part 107 Expiry</th><th>Status</th><th>Recurrent Due</th><th>Training Status</th><th>Account Status</th></tr></thead><tbody>${pilotRows}</tbody></table></section>`}

  ${dto.includeDocuments === false ? '' : `<section class="section"><h2>Document Vault Summary</h2><table><thead><tr><th>Category</th><th>Name</th><th>MIME Type</th><th>Expires</th><th>Status</th><th>Stored Path</th></tr></thead><tbody>${documentRows}</tbody></table></section>`}
</body>
</html>`;
  }
}
