import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { getRedisConnection } from './redis.util';

@Injectable()
export class JobsScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsScheduler.name);
  private queue?: Queue;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const connection = getRedisConnection(this.configService);
    if (!connection) {
      this.logger.warn('Redis not configured — skipping alert job scheduler.');
      return;
    }

    try {
      this.queue = new Queue('alerts', { connection });
      // Do not block Nest bootstrap if Redis is slow/unreachable.
      void this.queue
        .add(
          'daily-expiration-check',
          {},
          {
            jobId: 'daily-expiration-check',
            repeat: { pattern: '0 8 * * *' },
            removeOnComplete: 10,
            removeOnFail: 25,
          },
        )
        .then(() => this.logger.log('Scheduled daily expiration alert job.'))
        .catch((error: Error) => {
          this.logger.error(`Failed to schedule alert job: ${error.message}`);
        });
    } catch (error) {
      this.logger.error(
        `Alert scheduler disabled due to Redis error: ${(error as Error).message}`,
      );
    }
  }

  async onModuleDestroy() {
    await this.queue?.close().catch(() => undefined);
  }
}
