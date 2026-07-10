import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { EmailService } from './email.service';
import { JobsProcessor } from './jobs.processor';
import { JobsScheduler } from './jobs.scheduler';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    BullModule.registerQueueAsync({
      name: 'alerts',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: Number(configService.get('REDIS_PORT', 6379)),
        },
      }),
    }),
  ],
  providers: [EmailService, JobsProcessor, JobsScheduler],
  exports: [EmailService],
})
export class JobsModule {}
