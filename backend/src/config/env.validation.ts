import { ConfigService } from '@nestjs/config';

const MIN_SECRET_LENGTH = 32;
const PLACEHOLDER_PATTERN =
  /^(changeme|secret|password|local-dev-.+|replace_with_.+|your_.+|xxx+)$/i;

/**
 * Boot-time secret assertions. In production the process refuses to start
 * when required secrets are missing, too short, or still placeholders.
 * Call after the Nest app is created (ConfigModule has loaded .env by then)
 * and before listen().
 */
export function assertSecureConfig(config: ConfigService): void {
  const isProd = config.get<string>('app.nodeEnv') === 'production';
  if (!isProd) return;

  const problems: string[] = [];

  const redisPassword = config.get<string>('redis.password');
  if (!redisPassword || !redisPassword.trim()) {
    problems.push('REDIS_PASSWORD is required in production');
  }

  const jwtSecrets: Array<[string, string | undefined]> = [
    ['JWT_ACCESS_SECRET', config.get<string>('jwt.accessSecret')],
    ['JWT_REFRESH_SECRET', config.get<string>('jwt.refreshSecret')],
  ];
  for (const [name, value] of jwtSecrets) {
    if (!value || value.trim().length < MIN_SECRET_LENGTH) {
      problems.push(
        `${name} must be set and at least ${MIN_SECRET_LENGTH} characters in production`,
      );
    } else if (PLACEHOLDER_PATTERN.test(value.trim())) {
      problems.push(`${name} is still a placeholder value in production`);
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Refusing to boot in production — insecure configuration:\n  - ${problems.join('\n  - ')}`,
    );
  }
}
