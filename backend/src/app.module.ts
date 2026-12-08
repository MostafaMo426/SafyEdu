import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { RedisThrottlerStorage } from './common/throttler/redis-throttler.storage';
import { generateThrottlerKey } from './common/throttler/throttler-keys';
import { MongooseModule } from '@nestjs/mongoose';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { TenantModule } from './tenant/tenant.module';
import { LogisticsModule } from './logistics/logistics.module';
import { FinanceModule } from './finance/finance.module';
import { CanteenModule } from './canteen/canteen.module';
import { AcademicModule } from './academic/academic.module';
import { ContentModule } from './content/content.module';
import { CommunicationModule } from './communication/communication.module';
import { UsersModule } from './users/users.module';
import appConfig from './config/app.config';
import jwtConfig from './config/jwt.config';
import redisConfig from './config/redis.config';
import mongodbConfig from './config/mongodb.config';

@Module({
  imports: [
    // ── Configuration ──────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, jwtConfig, redisConfig, mongodbConfig],
      envFilePath: ['.env.local', '.env'],
    }),

    // ── Rate Limiting (global, Redis-backed) ──────────────────────
    // 100 requests per 60 seconds per IP by default. Counters live in
    // Redis so they are shared across app instances. Stricter per-route
    // limits are set with @Throttle in the controllers.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }],
        storage: new RedisThrottlerStorage(config),
        generateKey: generateThrottlerKey,
      }),
    }),

    // ── PostgreSQL (Prisma) ────────────────────────────────────────
    PrismaModule,

    // ── MongoDB (Mongoose) ─────────────────────────────────────────
    // High-velocity telemetry, audit logs, and push notification queues.
    // Connection URI is resolved from the config service so it can vary
    // across environments (dev → docker, staging → Atlas, prod → Atlas).
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongodb.uri'),
        // Recommended production options
        maxPoolSize: 20,          // Max concurrent Mongo connections per pod
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        // Mongoose-level settings
        autoIndex: true,          // Build indexes declared in schemas on startup
      }),
      inject: [ConfigService],
    }),

    // ── Feature Modules ────────────────────────────────────────────
    AuthModule,
    TenantModule,
    LogisticsModule,
    FinanceModule,
    CanteenModule,
    AcademicModule,
    ContentModule,
    CommunicationModule,
    UsersModule,
  ],
  providers: [
    // Apply the global rate limit to every route. Per-route @Throttle
    // decorators tighten auth endpoints; the guard also emits
    // Retry-After on 429 responses.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Global exception filter: generic 500s + request id in production.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
