import { BullModule } from '@nestjs/bull';
import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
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
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
          : undefined,
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: Number(configService.get('REDIS_PORT', 6379)),
        },
      }),
    }),
    PrismaModule,
    AuthModule,
    OrganizationsModule,
    AircraftModule,
    FlightsModule,
    MaintenanceModule,
    PilotsModule,
    DocumentsModule,
    AuditModule,
    BillingModule,
    JobsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
