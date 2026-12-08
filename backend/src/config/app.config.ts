import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  // Explicit CORS allowlist (comma-separated). No wildcard, no credentials
  // with '*'. Requests without an Origin header (curl, mobile, server-to-
  // server) are always allowed through.
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
}));
