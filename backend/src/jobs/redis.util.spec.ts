import { ConfigService } from '@nestjs/config';
import { getRedisConnection } from './redis.util';

describe('getRedisConnection', () => {
  const config = (values: Record<string, string | undefined>) =>
    ({
      get: (key: string, fallback?: string) => values[key] ?? fallback,
    }) as ConfigService;

  it('returns null when jobs are disabled', () => {
    expect(getRedisConnection(config({ DISABLE_JOBS: 'true', REDIS_HOST: 'localhost' }))).toBeNull();
  });

  it('returns null when redis is not configured', () => {
    expect(getRedisConnection(config({}))).toBeNull();
  });

  it('parses REDIS_URL', () => {
    const connection = getRedisConnection(
      config({ REDIS_URL: 'redis://user:pass@redis.example:6380/0' }),
    );
    expect(connection).toMatchObject({
      host: 'redis.example',
      port: 6380,
      username: 'user',
      password: 'pass',
    });
  });

  it('uses REDIS_HOST/PORT for local compose', () => {
    const connection = getRedisConnection(config({ REDIS_HOST: 'redis', REDIS_PORT: '6379' }));
    expect(connection).toMatchObject({ host: 'redis', port: 6379 });
  });
});
