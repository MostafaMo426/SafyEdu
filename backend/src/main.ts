import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import helmet from '@fastify/helmet';
import Redis from 'ioredis';
import { AppModule } from './app.module';
import { assertSecureConfig } from './config/env.validation';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: true,
      // Hardening: 5 MB JSON body cap — large enough for future bulk/CSV
      // imports without per-route plumbing (file uploads go through
      // @fastify/multipart with their own 500 MB limit). trustProxy is a
      // hop count from TRUST_PROXY_HOPS (default 1) because the app runs
      // behind a reverse proxy / load balancer.
      bodyLimit: 5 * 1024 * 1024,
      trustProxy: parseInt(process.env.TRUST_PROXY_HOPS || '1', 10),
    }),
    // rawBody: required for HMAC verification of payment gateway webhooks
    { rawBody: true },
  );

  const config = app.get(ConfigService);

  // ── Production secret assertions — refuse to boot if insecure ────
  assertSecureConfig(config);

  // ── Fastify Multipart (file uploads) ─────────────────────────────
  // Must be registered BEFORE any routes are processed.
  // Used by DeliveryController for video and PDF uploads.
  await app.register(require('@fastify/multipart'), {
    limits: {
      fileSize: 500 * 1024 * 1024, // 500 MB max upload size
      files: 1,                     // One file per request
    },
    attachFieldsToBody: false,      // Keep streams for manual processing
  });

  // ── Helmet — security headers + strict CSP ──────────────────────
  // @fastify/helmet sets CSP, X-Frame-Options/frame-ancestors, HSTS,
  // X-Content-Type-Options, Referrer-Policy and strips X-Powered-By.
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    // HSTS is only meaningful over HTTPS; helmet still emits it and
    // browsers ignore it on plain HTTP.
    strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: true },
  });

  // Swagger UI needs inline scripts/styles, so /api/docs gets its own
  // relaxed CSP instead of weakening the policy globally.
  const fastify = app.getHttpAdapter().getInstance();
  fastify.addHook('onSend', async (req, reply) => {
    if (req.url.startsWith('/api') && req.url.includes('/docs')) {
      reply.header(
        'content-security-policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline'; " +
          "style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; " +
          "font-src 'self' data:; connect-src 'self'",
      );
    }
  });

  // ── Global Validation ────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,        // Strip unknown properties
      forbidNonWhitelisted: true,
      transform: true,        // Auto-cast primitives
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── URI Versioning ───────────────────────────────────────────────
  app.enableVersioning({ type: VersioningType.URI });

  // ── CORS — explicit allowlist from CORS_ORIGINS (comma-separated) ──
  // Unknown origins get no Access-Control-Allow-Origin header and their
  // preflight is rejected. Requests with no Origin header (curl, mobile
  // apps, server-to-server) are allowed.
  const allowedOrigins = config.get<string[]>('app.corsOrigins', []);
  app.enableCors({
    origin: (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
  });

  // ── Global prefix ───────────────────────────────────────────────
  app.setGlobalPrefix('api');

  // ── Socket.IO + Redis Adapter (Horizontal WebSocket Scaling) ────
  // Two dedicated Redis clients for Socket.IO pub/sub.
  // CRITICAL: Socket.IO requires SEPARATE pub and sub clients because
  // a client in subscribe mode cannot issue regular commands.
  // The adapter intercepts server.to(room).emit() calls and routes
  // them through Redis PUBLISH, allowing any pod to broadcast to
  // clients connected to any other pod.
  const redisHost = config.get<string>('redis.host', 'localhost');
  const redisPort = config.get<number>('redis.port', 6379);
  const redisPassword = config.get<string>('redis.password');

  const pubClient = new Redis({
    host: redisHost,
    port: redisPort,
    password: redisPassword,
  });
  const subClient = pubClient.duplicate();

  // Switch the NestJS WebSocket adapter from the default WsAdapter
  // to Socket.IO so we can use namespaces, rooms, and the Redis adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  // Attach the Redis adapter to the Socket.IO server instance
  // This must happen after listen() resolves so server.httpServer exists
  app.getHttpServer().on('listening', () => {
    const ioServer = (app as any).httpServer?.io;
    if (ioServer) {
      ioServer.adapter(createAdapter(pubClient, subClient));
    }
  });

  // ── Swagger (OpenAPI) ────────────────────────────────────────────
  if (config.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SafyEdu API')
      .setDescription(
        'Multi-Tenant School Management SaaS — REST API Documentation',
      )
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'access-token',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = config.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 SafyEdu API running on: http://localhost:${port}/api`);
  console.log(`📡 WebSocket gateway: ws://localhost:${port}/bus-tracking`);
  console.log(`📚 Swagger docs at: http://localhost:${port}/api/docs`);
}

bootstrap();

