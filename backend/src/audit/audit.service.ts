import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import puppeteer from 'puppeteer';
import { AuditLogService } from '../common/services/audit-log.service';
import { escapeHtml } from '../common/utils/html.util';
import { PrismaService } from '../prisma/prisma.service';
import { AuditExportDto } from './audit.dto';
import { calculateDaysUntil } from '../common/utils/date.util';

type AuditOrganization = Prisma.OrganizationGetPayload<{
  include: {
    aircraft: true;
    pilots: { include: { certifications: true } };
    documents: true;
    authorizations: true;
  };
}>;

type AuditFlightLog = Prisma.FlightLogGetPayload<{
  include: { aircraft: true; pilot: true; authorization: true };
}>;

type AuditMaintenanceRecord = Prisma.MaintenanceRecordGetPayload<{
  include: { aircraft: true };
}>;

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async exportAuditPackage(orgId: string, userId: string, dto: AuditExportDto) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    const organization = await this.prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        aircraft: { where: { deletedAt: null }, orderBy: { registrationNumber: 'asc' } },
        pilots: { include: { certifications: true }, orderBy: { name: 'asc' } },
        documents: { orderBy: { expiresAt: 'asc' } },
        authorizations: { orderBy: { expiresAt: 'asc' } },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    const [flightLogs, maintenanceRecords] = await Promise.all([
      dto.includeFlightLogs !== false
        ? this.prisma.flightLog.findMany({
            where: { orgId, deletedAt: null, date: { gte: startDate, lte: endDate } },
            include: { aircraft: true, pilot: true, authorization: true },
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
      const buffer = Buffer.from(
        await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: { top: '18mm', right: '12mm', bottom: '18mm', left: '12mm' },
        }),
      );

      await this.auditLog.create({
        orgId,
        userId,
        action: AuditAction.EXPORT,
        entityType: 'AuditPackage',
        summary: `Exported audit package ${startDate.toISOString()} - ${endDate.toISOString()}`,
      });

      return buffer;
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
    const e = escapeHtml;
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
                <td>${e(fmt(flight.date))}</td>
                <td>${e(flight.aircraft.registrationNumber)}</td>
                <td>${e(flight.pilot?.name || 'Unassigned')}</td>
                <td>${e(flight.location)}</td>
                <td>${e(flight.flightType)}</td>
                <td>${e(flight.authorization?.approvalNumber || '—')}</td>
                <td>${e(flight.duration)} min</td>
                <td>${e(flight.distance ?? '—')} km</td>
                <td>${e(flight.maxAltitude ?? '—')} m</td>
                <td>${e(flight.purpose)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="10">No flight logs in selected period.</td></tr>';

    const maintenanceRows = maintenanceRecords.length
      ? maintenanceRecords
          .map(
            (record) => `
              <tr>
                <td>${e(fmt(record.performedAt))}</td>
                <td>${e(record.aircraft.registrationNumber)}</td>
                <td>${e(record.type)}</td>
                <td>${e(record.description)}</td>
                <td>${e(record.performedBy)}</td>
                <td>${e(fmt(record.nextDueAt))}</td>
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
                <td>${e(pilot.name)}</td>
                <td>${e(pilot.email)}</td>
                <td>${e(pilot.part107CertNumber || '—')}</td>
                <td>${e(fmt(pilot.part107ExpiresAt))}</td>
                <td>${badge(pilot.part107ExpiresAt)}</td>
                <td>${e(fmt(pilot.medicalExpiresAt))}</td>
                <td>${badge(pilot.medicalExpiresAt)}</td>
                <td>${e(fmt(pilot.recurrentTrainingDue))}</td>
                <td>${badge(pilot.recurrentTrainingDue)}</td>
                <td>${e(pilot.status)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="10">No pilots on file.</td></tr>';

    const documentRows = organization.documents.length
      ? organization.documents
          .map(
            (document) => `
              <tr>
                <td>${e(document.category)}</td>
                <td>${e(document.name)}</td>
                <td>${e(document.mimeType || '—')}</td>
                <td>${e(fmt(document.expiresAt))}</td>
                <td>${badge(document.expiresAt)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="5">No documents on file.</td></tr>';

    const aircraftRows = organization.aircraft.length
      ? organization.aircraft
          .map(
            (aircraft) => `
              <tr>
                <td>${e(aircraft.registrationNumber)}</td>
                <td>${e(`${aircraft.make} ${aircraft.model}`)}</td>
                <td>${e(aircraft.serialNumber)}</td>
                <td>${e(aircraft.nickname || '—')}</td>
                <td>${e(aircraft.remoteIdSerial || '—')}</td>
                <td>${e(aircraft.daaSystem || '—')}</td>
                <td>${e(aircraft.status)}</td>
                <td>${e(fmt(aircraft.purchaseDate))}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="8">No aircraft on file.</td></tr>';

    const authRows = organization.authorizations.length
      ? organization.authorizations
          .map(
            (auth) => `
              <tr>
                <td>${e(auth.type)}</td>
                <td>${e(auth.approvalNumber)}</td>
                <td>${e(auth.title)}</td>
                <td>${e(auth.status)}</td>
                <td>${e(auth.geographicBounds || '—')}</td>
                <td>${e(auth.maxAltitudeFt ?? '—')}</td>
                <td>${e(fmt(auth.effectiveAt))}</td>
                <td>${e(fmt(auth.expiresAt))}</td>
                <td>${badge(auth.expiresAt)}</td>
              </tr>`,
          )
          .join('')
      : '<tr><td colspan="9">No authorizations on file.</td></tr>';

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
      <h1 style="margin-top:18px; font-size:30px;">${e(organization.name)}</h1>
      <p class="subtle" style="margin-top:16px; font-size:15px;">Prepared for operational readiness, internal QA, and regulatory review.</p>
    </div>
    <div>
      <p><strong>Report period:</strong> ${e(fmt(startDate))} - ${e(fmt(endDate))}</p>
      <p><strong>Generated:</strong> ${e(fmt(new Date()))}</p>
      <p><strong>Plan:</strong> ${e(organization.plan)}</p>
    </div>
  </section>

  <section class="section">
    <h2>Organization Summary</h2>
    <div class="summary-grid">
      <div class="summary-card"><strong>Aircraft</strong><br/>${organization.aircraft.length}</div>
      <div class="summary-card"><strong>Pilots</strong><br/>${organization.pilots.length}</div>
      <div class="summary-card"><strong>Authorizations</strong><br/>${organization.authorizations.length}</div>
      <div class="summary-card"><strong>Flights in Period</strong><br/>${flightLogs.length}</div>
    </div>
    <p class="footer-note">Items with near-term expiration or overdue status are color-coded for rapid review.</p>
  </section>

  <section class="section">
    <h2>Aircraft Registry</h2>
    <table>
      <thead><tr><th>FAA Registration</th><th>Aircraft</th><th>Serial Number</th><th>Nickname</th><th>Remote ID</th><th>DAA</th><th>Status</th><th>Purchase Date</th></tr></thead>
      <tbody>${aircraftRows}</tbody>
    </table>
  </section>

  <section class="section">
    <h2>Authorizations / Waivers / COAs</h2>
    <table>
      <thead><tr><th>Type</th><th>Approval #</th><th>Title</th><th>Status</th><th>Bounds</th><th>Max Alt (ft)</th><th>Effective</th><th>Expires</th><th>Status</th></tr></thead>
      <tbody>${authRows}</tbody>
    </table>
  </section>

  ${dto.includeFlightLogs === false ? '' : `<section class="section"><h2>Flight Logs</h2><table><thead><tr><th>Date</th><th>Aircraft</th><th>Pilot</th><th>Location</th><th>Type</th><th>Authorization</th><th>Duration</th><th>Distance</th><th>Max Altitude</th><th>Purpose</th></tr></thead><tbody>${flightRows}</tbody></table></section>`}

  ${dto.includeMaintenance === false ? '' : `<section class="section"><h2>Maintenance Records</h2><table><thead><tr><th>Performed</th><th>Aircraft</th><th>Type</th><th>Description</th><th>Performed By</th><th>Next Due</th><th>Status</th></tr></thead><tbody>${maintenanceRows}</tbody></table></section>`}

  ${dto.includePilots === false ? '' : `<section class="section"><h2>Pilot Currency Status</h2><table><thead><tr><th>Pilot</th><th>Email</th><th>Part 107 Cert</th><th>Part 107 Expiry</th><th>Status</th><th>Medical</th><th>Medical Status</th><th>Recurrent Due</th><th>Training Status</th><th>Account Status</th></tr></thead><tbody>${pilotRows}</tbody></table></section>`}

  ${dto.includeDocuments === false ? '' : `<section class="section"><h2>Document Vault Summary</h2><table><thead><tr><th>Category</th><th>Name</th><th>MIME Type</th><th>Expires</th><th>Status</th></tr></thead><tbody>${documentRows}</tbody></table></section>`}
</body>
</html>`;
  }
}
