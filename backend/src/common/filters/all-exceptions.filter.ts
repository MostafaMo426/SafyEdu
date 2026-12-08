import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Global exception filter.
 *
 * - 4xx HttpExceptions pass their intended response through unchanged
 *   (they are deliberate, client-safe messages).
 * - 5xx / unknown errors: in production the client gets a generic message
 *   plus a request id; the full error and stack are logged under that id.
 *   In development the original error detail is returned for debugging.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<FastifyReply>();
    const req = ctx.getRequest<FastifyRequest & { id?: string }>();

    const requestId =
      req.id ??
      (req.headers['x-request-id'] as string | undefined) ??
      randomUUID();
    res.header('x-request-id', requestId);

    const isProd = this.config.get<string>('app.nodeEnv') === 'production';
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const err =
        exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(
        `[${requestId}] ${req.method} ${req.url} → ${status}: ${err.message}`,
        err.stack,
      );

      if (isProd) {
        return res.status(status).send({
          statusCode: status,
          message: 'Internal server error',
          requestId,
        });
      }
      return res.status(status).send({
        statusCode: status,
        message: err.message,
        stack: err.stack,
        requestId,
      });
    }

    // Client errors: forward the HttpException's own response body.
    const body =
      exception instanceof HttpException
        ? exception.getResponse()
        : { statusCode: status, message: 'Request failed' };
    return res.status(status).send(body);
  }
}
