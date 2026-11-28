import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

interface MemoryBucket {
  count: number;
  expiresAt: number;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private redisAvailable = false;
  private readonly memoryFallback = new Map<string, MemoryBucket>();

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const host = this.configService.get<string>('REDIS_HOST', 'localhost');
    const port = Number(this.configService.get<string>('REDIS_PORT', '6379'));

    try {
      this.client = new Redis({
        host,
        port,
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
        retryStrategy: (times) => Math.min(times * 1000, 15_000),
      });

      this.client.on('ready', () => {
        this.redisAvailable = true;
        this.logger.log(`Redis connected at ${host}:${port}`);
      });

      this.client.on('error', (err) => {
        if (this.redisAvailable) {
          this.logger.warn(`Redis connection error, using memory fallback: ${err.message}`);
        }
        this.redisAvailable = false;
      });

      this.client.on('close', () => {
        this.redisAvailable = false;
      });

      await this.client.connect().catch((err) => {
        this.logger.warn(
          `Redis unavailable at startup (${host}:${port}), falling back to in-memory rate limiter: ${(err as Error).message}`,
        );
        this.redisAvailable = false;
      });
    } catch (err) {
      this.logger.warn(`Failed initializing Redis client: ${(err as Error).message}`);
      this.redisAvailable = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
      this.client = null;
    }
  }

  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<RateLimitResult> {
    if (this.client && this.redisAvailable) {
      try {
        const count = await this.client.incr(key);
        if (count === 1) {
          await this.client.expire(key, windowSeconds);
        }
        const ttl = await this.client.ttl(key);
        const resetInSeconds = ttl > 0 ? ttl : windowSeconds;
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetInSeconds,
        };
      } catch (err) {
        this.logger.warn(
          `Redis rate limit failed, falling back to memory: ${(err as Error).message}`,
        );
        this.redisAvailable = false;
      }
    }

    return this.checkMemoryRateLimit(key, limit, windowSeconds);
  }

  private checkMemoryRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): RateLimitResult {
    const now = Date.now();
    const existing = this.memoryFallback.get(key);

    if (!existing || existing.expiresAt <= now) {
      this.memoryFallback.set(key, {
        count: 1,
        expiresAt: now + windowSeconds * 1000,
      });
      // Opportunistic cleanup of expired keys
      if (this.memoryFallback.size > 1000) {
        for (const [k, v] of this.memoryFallback.entries()) {
          if (v.expiresAt <= now) {
            this.memoryFallback.delete(k);
          }
        }
      }
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        resetInSeconds: windowSeconds,
      };
    }

    existing.count += 1;
    const resetInSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    return {
      allowed: existing.count <= limit,
      remaining: Math.max(0, limit - existing.count),
      resetInSeconds,
    };
  }
}
