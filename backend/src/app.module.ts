import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { AircraftModule } from './aircraft/aircraft.module';
import { FlightsModule } from './flights/flights.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { PilotsModule } from './pilots/pilots.module';
import { DocumentsModule } from './documents/documents.module';
import { AuditModule } from './audit/audit.module';
import { BillingModule } from './billing/billing.module';
import { JobsModule } from './jobs/jobs.module';
import { AuthorizationsModule } from './authorizations/authorizations.module';
import { IncidentsModule } from './incidents/incidents.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuditLogModule } from './common/services/audit-log.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: configService.get('SMTP_HOST')
          ? {
              host: configService.get('SMTP_HOST'),
              port: Number(configService.get('SMTP_PORT') || 587),
              secure: false,
              auth: configService.get('SMTP_USER')
                ? {
                    user: configService.get('SMTP_USER'),
                    pass: configService.get('SMTP_PASS'),
                  }
                : undefined,
            }
          : {
              jsonTransport: true,
            },
      }),
    }),
    PrismaModule,
    AuditLogModule,
    HealthModule,
    AuthModule,
    OrganizationsModule,
    AircraftModule,
    FlightsModule,
    MaintenanceModule,
    PilotsModule,
    DocumentsModule,
    AuthorizationsModule,
    IncidentsModule,
    AuditModule,
    BillingModule,
    JobsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
