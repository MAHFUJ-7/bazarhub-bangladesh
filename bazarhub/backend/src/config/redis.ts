import Redis from 'ioredis';
import config from './env';

declare global {
  // eslint-disable-next-line no-var
  var redis: Redis | undefined;
}

const redis = global.redis || new Redis({
  host: config.redisHost,
  port: config.redisPort,
  password: config.redisPassword,
  db: config.redisDb,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

if (config.nodeEnv === 'development') {
  global.redis = redis;
}

// Event handlers
redis.on('error', (err) => {
  console.error('Redis error:', err);
});

redis.on('connect', () => {
  console.log('Connected to Redis');
});

export default redis;

// Cache utilities
export const cache = {
  async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  },

  async set(key: string, value: any, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await redis.setex(key, ttl, serialized);
    } else {
      await redis.set(key, serialized);
    }
  },

  async del(key: string): Promise<void> {
    await redis.del(key);
  },

  async delPattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },

  // User session cache
  async setUserSession(userId: string, token: string, ttl: number): Promise<void> {
    await this.set(`session:${userId}`, token, ttl);
  },

  async getUserSession(userId: string): Promise<string | null> {
    return await this.get<string>(`session:${userId}`);
  },

  // Product cache
  async getProduct(productId: string): Promise<any | null> {
    return await this.get(`product:${productId}`);
  },

  async setProduct(productId: string, product: any, ttl: number = 3600): Promise<void> {
    await this.set(`product:${productId}`, product, ttl);
  },

  // Trust score cache
  async getTrustScore(userId: string): Promise<number | null> {
    return await this.get<number>(`trustscore:${userId}`);
  },

  async setTrustScore(userId: string, score: number, ttl: number = 1800): Promise<void> {
    await this.set(`trustscore:${userId}`, score, ttl);
  },

  // Rate limiting
  async incrementRateLimit(key: string, windowMs: number): Promise<number> {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, Math.floor(windowMs / 1000));
    }
    return count;
  },
};
