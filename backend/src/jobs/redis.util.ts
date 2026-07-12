import { ConnectionOptions } from 'bullmq';
import { ConfigService } from '@nestjs/config';

/**
 * Resolve Redis connection for BullMQ.
 * Railway Redis plugin provides REDIS_URL; local Compose uses REDIS_HOST/PORT.
 */
export const getRedisConnection = (configService: ConfigService): ConnectionOptions | null => {
  const disable = configService.get<string>('DISABLE_JOBS');
  if (disable === 'true' || disable === '1') {
    return null;
  }

  const redisUrl = configService.get<string>('REDIS_URL') || configService.get<string>('REDIS_PRIVATE_URL');
  if (redisUrl) {
    try {
      const parsed = new URL(redisUrl);
      return {
        host: parsed.hostname,
        port: Number(parsed.port || 6379),
        username: parsed.username || undefined,
        password: parsed.password || undefined,
        tls: parsed.protocol === 'rediss:' ? {} : undefined,
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        connectTimeout: 5000,
      };
    } catch {
      return null;
    }
  }

  const host = configService.get<string>('REDIS_HOST');
  if (!host) {
    return null;
  }

  return {
    host,
    port: Number(configService.get('REDIS_PORT', 6379)),
    password: configService.get<string>('REDIS_PASSWORD') || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    connectTimeout: 5000,
  };
};
