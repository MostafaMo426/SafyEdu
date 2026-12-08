import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRecord } from '@nestjs/throttler/dist/throttler-storage-record.interface';

/**
 * Redis-backed ThrottlerStorage so rate-limit counters are shared across
 * app instances instead of living in per-process memory.
 *
 * Key layout (per generated throttler key + throttler name):
 *   throttle:hits:{key}:{name}  — INCR counter, PEXPIRE = ttl (fixed window
 *                                 from first hit, matching the in-memory impl)
 *   throttle:block:{key}:{name} — '1' with PEXPIRE = blockDuration; checked
 *                                 first so blocked requests never extend it
 */
@Injectable()
export class RedisThrottlerStorage
  implements ThrottlerStorage, OnModuleDestroy
{
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis({
      host: config.get<string>('redis.host', 'localhost'),
      port: config.get<number>('redis.port', 6379),
      password: config.get<string>('redis.password'),
      db: config.get<number>('redis.db', 0),
      lazyConnect: false,
    });
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const hitsKey = `throttle:hits:${key}:${throttlerName}`;
    const blockKey = `throttle:block:${key}:${throttlerName}`;

    const blockTtl = await this.redis.pttl(blockKey);
    if (blockTtl > 0) {
      const hits = await this.redis.get(hitsKey);
      return {
        totalHits: Number(hits ?? limit + 1),
        timeToExpire: await this.redis.pttl(hitsKey),
        isBlocked: true,
        timeToBlockExpire: blockTtl,
      };
    }

    const hits = await this.redis.incr(hitsKey);
    if (hits === 1) {
      await this.redis.pexpire(hitsKey, ttl);
    }
    const timeToExpire = await this.redis.pttl(hitsKey);

    let isBlocked = false;
    let timeToBlockExpire = 0;
    if (hits > limit) {
      isBlocked = true;
      timeToBlockExpire = blockDuration;
      await this.redis.set(blockKey, '1', 'PX', blockDuration);
    }

    return { totalHits: hits, timeToExpire, isBlocked, timeToBlockExpire };
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
