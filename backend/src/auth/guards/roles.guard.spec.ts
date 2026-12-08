import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SystemRole } from '@prisma/client';
import { RolesGuard } from './roles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

function makeContext(user: any, metadata: Record<string, any> = {}) {
  const handler = () => undefined;
  const klass = class {};
  return {
    getHandler: () => handler,
    getClass: () => klass,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    _handler: handler,
    _class: klass,
    _metadata: metadata,
  } as unknown as ExecutionContext & {
    _handler: any;
    _class: any;
    _metadata: Record<string, any>;
  };
}

function makeReflector(metadata: Record<string, any>) {
  return {
    getAllAndOverride: jest.fn((key: string) => metadata[key]),
  } as unknown as Reflector;
}

const parentUser = {
  sub: 'user-1',
  email: 'parent@school.com',
  tenantId: 'tenant-1',
  roles: [SystemRole.PARENT],
};

describe('RolesGuard (global RBAC)', () => {
  it('allows a route with no @Roles metadata for any authenticated user', () => {
    const guard = new RolesGuard(makeReflector({}));
    const ctx = makeContext(parentUser);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows a @Public() route even with no authenticated user', () => {
    const guard = new RolesGuard(
      makeReflector({ [IS_PUBLIC_KEY]: true, [ROLES_KEY]: [SystemRole.SCHOOL_ADMIN] }),
    );
    const ctx = makeContext(undefined);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows a route with no @Roles metadata and no user only if public', () => {
    // Non-public, no roles metadata, no user: passes roles check
    // (JwtAuthGuard is responsible for rejecting unauthenticated requests).
    const guard = new RolesGuard(makeReflector({}));
    const ctx = makeContext(undefined);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects a user without the required role with 403', () => {
    const guard = new RolesGuard(
      makeReflector({ [ROLES_KEY]: [SystemRole.SCHOOL_ADMIN] }),
    );
    const ctx = makeContext(parentUser);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('allows a user holding one of the required roles', () => {
    const guard = new RolesGuard(
      makeReflector({
        [ROLES_KEY]: [SystemRole.TEACHER, SystemRole.HEAD_OF_DEPARTMENT, SystemRole.SCHOOL_ADMIN],
      }),
    );
    const ctx = makeContext({ ...parentUser, roles: [SystemRole.TEACHER] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('regression: TEACHER is denied on the canteen POS route', () => {
    // POST /canteen/purchase requires CANTEEN_OPERATOR or SCHOOL_ADMIN.
    const guard = new RolesGuard(
      makeReflector({
        [ROLES_KEY]: [SystemRole.CANTEEN_OPERATOR, SystemRole.SCHOOL_ADMIN],
      }),
    );
    const ctx = makeContext({ ...parentUser, roles: [SystemRole.TEACHER] });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('lets SUPERADMIN bypass role checks', () => {
    const guard = new RolesGuard(
      makeReflector({ [ROLES_KEY]: [SystemRole.SCHOOL_ADMIN] }),
    );
    const ctx = makeContext({ ...parentUser, roles: [SystemRole.SUPERADMIN] });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('rejects a @Roles route when req.user is missing', () => {
    const guard = new RolesGuard(
      makeReflector({ [ROLES_KEY]: [SystemRole.SCHOOL_ADMIN] }),
    );
    const ctx = makeContext(undefined);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});

describe('JwtAuthGuard @Public bypass', () => {
  it('returns true immediately for @Public routes without invoking passport', () => {
    const reflector = makeReflector({ [IS_PUBLIC_KEY]: true });
    const guard = new JwtAuthGuard(reflector);
    // Spy on the passport parent to prove it is never called
    const superSpy = jest
      .spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate')
      .mockReturnValue(true);
    const ctx = makeContext(undefined);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(superSpy).not.toHaveBeenCalled();
    superSpy.mockRestore();
  });
});
