import { Observable } from 'rxjs';
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { tenantStorage, buildTenantStore } from './tenant-context';

/**
 * Global interceptor that binds the JWT tenantId to the async
 * context for the duration of the request. Registered via
 * APP_INTERCEPTOR so it wraps every controller handler — including
 * service calls made inside Prisma $transaction callbacks.
 *
 * Runs AFTER guards, so req.user is already populated by
 * JwtAuthGuard. On @Public() routes req.user is undefined and the
 * store is marked bypass, leaving pre-auth queries (login by email,
 * refresh token lookup, payment webhooks) unfiltered.
 */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }
    const request = context.switchToHttp().getRequest();
    const store = buildTenantStore(request.user);

    // The Observable wrapper (rather than defer/mergeMap) guarantees
    // that next.handle() is subscribed to INSIDE als.run(), so the
    // route handler and every downstream async continuation execute
    // within this request's tenant context.
    return new Observable((subscriber) => {
      tenantStorage.run(store, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
