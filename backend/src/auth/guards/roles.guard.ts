import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SystemRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtPayload } from '../auth.service';

/**
 * Global Role-Based Access Control guard.
 *
 * Evaluation order:
 *  1. Route marked @Public() → allow (no identity required).
 *  2. No @Roles() metadata on route or controller → allow
 *     (authentication is still enforced by the global JwtAuthGuard).
 *  3. SUPERADMIN bypasses all role checks.
 *  4. User must hold at least one of the required roles.
 *
 * Department-level scoping is enforced at the service/query layer,
 * not here — the JWT payload does not carry department assignments.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<SystemRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Route has no role restriction — any authenticated user may pass
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const { user }: { user?: JwtPayload } =
      context.switchToHttp().getRequest();

    if (!user || !Array.isArray(user.roles)) {
      throw new ForbiddenException('Authentication required');
    }

    // SUPERADMIN bypasses all restrictions
    if (user.roles.includes(SystemRole.SUPERADMIN)) return true;

    const hasRole = requiredRoles.some((role) => user.roles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required role(s): ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
