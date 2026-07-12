import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueueEvents, Worker } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { calculateDaysUntil } from '../common/utils/date.util';
import { EmailService } from './email.service';
import { getRedisConnection } from './redis.util';

@Injectable()
export class JobsProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsProcessor.name);
  private worker?: Worker;
  private events?: QueueEvents;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  onModuleInit() {
    const connection = getRedisConnection(this.configService);
    if (!connection) {
      this.logger.warn('Redis not configured — skipping alert worker.');
      return;
    }

    try {
      this.worker = new Worker(
        'alerts',
        async () => {
          await this.runExpirationChecks();
        },
        { connection },
      );

      this.events = new QueueEvents('alerts', { connection });
      this.worker.on('completed', () => this.logger.log('Processed expiration alert job.'));
      this.worker.on('failed', (_job, error) => this.logger.error('Expiration alert job failed', error));
      this.worker.on('error', (error) => this.logger.error(`Alert worker error: ${error.message}`));
    } catch (error) {
      this.logger.error(`Alert worker disabled due to Redis error: ${(error as Error).message}`);
    }
  }

  async onModuleDestroy() {
    await this.worker?.close().catch(() => undefined);
    await this.events?.close().catch(() => undefined);
  }

  async runExpirationChecks() {
    const organizations = await this.prisma.organization.findMany({
      include: {
        users: { where: { role: { in: ['OWNER', 'ADMIN'] } } },
        pilots: { include: { certifications: true } },
        documents: true,
        maintenance: { include: { aircraft: true } },
        authorizations: true,
      },
    });

    for (const organization of organizations) {
      const pilotAlerts = organization.pilots.flatMap((pilot) => {
        const items = [
          { label: `${pilot.name} Part 107`, date: pilot.part107ExpiresAt },
          { label: `${pilot.name} medical`, date: pilot.medicalExpiresAt },
          { label: `${pilot.name} recurrent training`, date: pilot.recurrentTrainingDue },
          { label: `${pilot.name} flight review`, date: pilot.flightReviewDue },
          ...pilot.certifications.map((cert) => ({
            label: `${pilot.name} ${cert.type}`,
            date: cert.expiresAt,
          })),
        ];
        return items
          .map((item) => ({ ...item, days: calculateDaysUntil(item.date) }))
          .filter((item) => item.days !== null && item.days <= 90);
      });

      const authorizationAlerts = organization.authorizations
        .map((auth) => ({
          label: `${auth.type}: ${auth.approvalNumber}`,
          date: auth.expiresAt,
          days: calculateDaysUntil(auth.expiresAt),
        }))
        .filter((item) => item.days !== null && item.days <= 90);

      const documentAlerts = organization.documents
        .map((document) => ({
          label: `${document.category}: ${document.name}`,
          date: document.expiresAt,
          days: calculateDaysUntil(document.expiresAt),
        }))
        .filter((item) => item.days !== null && item.days <= 90);

      const maintenanceAlerts = organization.maintenance
        .map((record) => ({
          label: `${record.aircraft.registrationNumber} ${record.type}`,
          date: record.nextDueAt,
          days: calculateDaysUntil(record.nextDueAt),
        }))
        .filter((item) => item.days !== null && item.days <= 90);

      const alerts = [
        ...pilotAlerts,
        ...authorizationAlerts,
        ...documentAlerts,
        ...maintenanceAlerts,
      ]
        .filter((item) => item.days !== null)
        .sort((a, b) => (a.days as number) - (b.days as number));

      if (!alerts.length || !organization.users.length) continue;

      const rows = alerts
        .map((item) => {
          const days = item.days as number;
          const bucket = days < 0 ? 'EXPIRED' : days <= 30 ? '30-DAY' : days <= 60 ? '60-DAY' : '90-DAY';
          return `<tr><td>${bucket}</td><td>${item.label}</td><td>${item.date?.toLocaleDateString() || '—'}</td><td>${days}</td></tr>`;
        })
        .join('');

      const html = `
        <h2>${organization.name} compliance alerts</h2>
        <p>The following items are expired or due within 90 days.</p>
        <table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;">
          <thead><tr><th>Window</th><th>Item</th><th>Due Date</th><th>Days Remaining</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;

      await Promise.all(
        organization.users.map((user) =>
          this.emailService.sendAlertEmail(
            user.email,
            `${organization.name} drone compliance alerts`,
            html,
          ),
        ),
      );
    }
  }
}
