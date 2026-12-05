import { Injectable, NestMiddleware } from '@nestjs/common';
import { requestPathStorage } from './tenant-context';

/**
 * Binds the request path into AsyncLocalStorage before guards and
 * interceptors run, so the fail-closed Prisma error can report which
 * route triggered a missing tenant context. Path only — never query
 * values (which can carry tokens or credentials).
 *
 * Adapter-agnostic: works on both Express (`originalUrl`) and
 * Fastify (`raw.url`).
 */
@Injectable()
export class TenantPathMiddleware implements NestMiddleware {
  use(req: any, _res: any, next: () => void) {
    const rawUrl =
      req.originalUrl ?? req.raw?.url ?? req.url ?? '';
    const path = String(rawUrl).split('?')[0];
    requestPathStorage.run({ path }, () => next());
  }
}
