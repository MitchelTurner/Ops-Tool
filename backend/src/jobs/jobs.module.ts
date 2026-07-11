import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { EmailService } from './email.service';
import { JobsProcessor } from './jobs.processor';
import { JobsScheduler } from './jobs.scheduler';

@Module({
  imports: [PrismaModule, ConfigModule],
  providers: [EmailService, JobsProcessor, JobsScheduler],
  exports: [EmailService],
})
export class JobsModule {}
