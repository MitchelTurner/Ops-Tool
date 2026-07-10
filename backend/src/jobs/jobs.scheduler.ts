import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

@Injectable()
export class JobsScheduler implements OnModuleInit, OnModuleDestroy {
  private queue?: Queue;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const connection = {
      host: this.configService.get('REDIS_HOST', 'localhost'),
      port: Number(this.configService.get('REDIS_PORT', 6379)),
    };

    this.queue = new Queue('alerts', { connection });
    await this.queue.add(
      'daily-expiration-check',
      {},
      {
        jobId: 'daily-expiration-check',
        repeat: { pattern: '0 8 * * *' },
        removeOnComplete: 10,
        removeOnFail: 25,
      },
    );
  }

  async onModuleDestroy() {
    await this.queue?.close();
  }
}
