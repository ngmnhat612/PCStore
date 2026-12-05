import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'redis';
import { INestApplication, Logger } from '@nestjs/common';

export class RedisIoAdapter extends IoAdapter {
  private readonly adapterLogger = new Logger(RedisIoAdapter.name);
  private pubClient!: RedisClientType;
  private subClient!: RedisClientType;
  private adapterConstructor!: ReturnType<typeof createAdapter>;

  constructor(app: INestApplication) {
    super(app);
  }

  async connect(): Promise<void> {
    const redisUrl = this.buildRedisUrl();
    this.adapterLogger.log(`Connecting Redis adapter to ${redisUrl}`);

    this.pubClient = createClient({ url: redisUrl }) as RedisClientType;
    this.subClient = this.pubClient.duplicate() as RedisClientType;

    this.pubClient.on('error', (err) =>
      this.adapterLogger.error(`Redis pub error: ${err.message}`),
    );
    this.subClient.on('error', (err) =>
      this.adapterLogger.error(`Redis sub error: ${err.message}`),
    );

    await Promise.all([this.pubClient.connect(), this.subClient.connect()]);
    this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
    this.adapterLogger.log('Redis adapter connected');
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options);
    server.adapter(this.adapterConstructor);
    return server;
  }

  async closeConnections(): Promise<void> {
    await Promise.allSettled([
      this.pubClient?.quit(),
      this.subClient?.quit(),
    ]);
    this.adapterLogger.log('Redis adapter connections closed');
  }

  private buildRedisUrl(): string {
    const host = process.env.REDIS_HOST ?? 'redis';
    const port = process.env.REDIS_PORT ?? '6379';
    return `redis://${host}:${port}`;
  }
}