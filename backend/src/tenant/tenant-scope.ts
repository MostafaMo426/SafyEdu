import { Prisma } from '@prisma/client';
import { currentTenantStore, currentRequestPath } from './tenant-context';

/**
 * Tenant isolation scope for the Prisma middleware.
 *
 * Two model categories:
 *
 *  DIRECT_TENANT_MODELS — have their own `tenantId` column.
 *    Reads/updates/deletes get `where.tenantId = <ctx>`; creates get
 *    `data.tenantId = <ctx>` injected automatically.
 *
 *  TRANSITIVE_TENANT_SCOPES — no `tenantId` column; tenancy is
 *    inherited through a relation. The map value is a Prisma `where`
 *    template (possibly nested) whose TENANT placeholder resolves to
 *    the request's tenantId. Creates on these models are NOT
 *    rewritten — the FK parent is expected to have been resolved
 *    under tenant context already.
 *
 * Deliberately UNSCOPED (global tables):
 *   Tenant            — the tenant registry itself (SUPERADMIN only)
 *   Permission        — global permission catalogue
 *   Role / RolePermission — Role.tenantId is NULL for platform-wide
 *                       system roles; filtering would hide them.
 */

const TENANT = '__TENANT_ID__';

const DIRECT_TENANT_MODELS = new Set([
  'TenantSubscription',
  'Department',
  'AcademicYear',
  'Classroom',
  'User', // tenantId nullable (NULL = SUPERADMIN); equality filter still correct
  'UserRole',
  'StudentProfile',
  'TeacherProfile',
  'ParentProfile',
  'BusMatronProfile',
  'Subject',
  'Wallet',
  'CanteenCategory',
  'CanteenItem',
  'CanteenTransaction',
  'BusRoute',
  'StoreItem',
  'StoreOrder',
  'TicketQueue',
  'Ticket',
  'Announcement',
  'Video',
  'LibraryDocument',
]);

const TRANSITIVE_TENANT_SCOPES: Record<string, any> = {
  AcademicTerm: { academicYear: { tenantId: TENANT } },
  Stage: { department: { tenantId: TENANT } },
  GradeLevel: { stage: { department: { tenantId: TENANT } } },
  RefreshToken: { user: { tenantId: TENANT } },
  ParentStudentLink: { studentProfile: { tenantId: TENANT } },
  Enrollment: { classroom: { tenantId: TENANT } },
  TimetableSlot: { classroom: { tenantId: TENANT } },
  Attendance: { classroom: { tenantId: TENANT } },
  Assessment: { subject: { tenantId: TENANT } },
  Grade: { subject: { tenantId: TENANT } },
  WalletTransaction: { wallet: { tenantId: TENANT } },
  CanteenTransactionLine: { transaction: { tenantId: TENANT } },
  BusStop: { route: { tenantId: TENANT } },
  BusRouteAssignment: { route: { tenantId: TENANT } },
  BoardingLog: { route: { tenantId: TENANT } },
  TeacherAvailability: { teacherProfile: { tenantId: TENANT } },
  TeacherSubstitution: {
    timetableSlot: { classroom: { tenantId: TENANT } },
  },
  PTMCycle: { term: { academicYear: { tenantId: TENANT } } },
  PTMSlot: { cycle: { term: { academicYear: { tenantId: TENANT } } } },
  PTMBooking: {
    slot: { cycle: { term: { academicYear: { tenantId: TENANT } } } },
  },
  StoreOrderLine: { order: { tenantId: TENANT } },
  Message: { ticket: { tenantId: TENANT } },
};

/** Actions whose `where` must be tenant-scoped. */
const WHERE_ACTIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
  'update',
  'updateMany',
  'updateManyAndReturn',
  'delete',
  'deleteMany',
  'upsert',
]);

/** Actions that create rows — direct models get tenantId stamped. */
const CREATE_ACTIONS = new Set([
  'create',
  'createMany',
  'createManyAndReturn',
]);

function fillTemplate(node: any, tenantId: string | null): any {
  if (node === TENANT) return tenantId;
  if (Array.isArray(node)) return node.map((n) => fillTemplate(n, tenantId));
  if (node && typeof node === 'object') {
    const out: Record<string, any> = {};
    for (const [key, value] of Object.entries(node)) {
      out[key] = fillTemplate(value, tenantId);
    }
    return out;
  }
  return node;
}

/**
 * Returns the tenant `where` fragment for a model, or null when the
 * model is global / out of scope.
 */
export function tenantWhereFor(
  model: string,
  tenantId: string | null,
): Record<string, any> | null {
  if (DIRECT_TENANT_MODELS.has(model)) {
    return { tenantId };
  }
  const template = TRANSITIVE_TENANT_SCOPES[model];
  if (!template) return null;
  return fillTemplate(template, tenantId);
}

/** True when `create` data for this model can carry a tenantId stamp. */
export function isDirectTenantModel(model: string): boolean {
  return DIRECT_TENANT_MODELS.has(model);
}

/**
 * Prisma $use middleware body. Mutates params.args to inject the
 * tenant scope derived from the AsyncLocalStorage request context.
 * No-op when there is no tenant context or it is marked bypass
 * (public routes, SUPERADMIN, pre-auth guard lookups).
 */
export function applyTenantScope(
  params: Prisma.MiddlewareParams,
): Prisma.MiddlewareParams {
  const store = currentTenantStore();
  if (!store) {
    // FAIL CLOSED: a Prisma query outside any tenant context means
    // either a bug (missing interceptor) or an exempted pre-auth /
    // WebSocket path that forgot runWithoutTenantScope(). Never
    // silently run unscoped.
    //
    // SECURITY: never include params.args in this message — query
    // values can carry emails, tokens and password hashes into logs.
    // Model + operation + request path are sufficient to locate the
    // offending call site.
    const path = currentRequestPath();
    throw new Error(
      `[TenantIsolation] Prisma ${params.action} on ${params.model ?? '?'} ` +
        `executed without tenant context` +
        (path ? ` (request: ${path})` : '') +
        '. Pre-auth/WS lookups must be wrapped in runWithoutTenantScope().',
    );
  }
  if (store.bypass || !params.model) return params;

  const tenantId = store.tenantId;
  const whereScope = tenantWhereFor(params.model, tenantId);
  if (!whereScope) return params;

  const args: any = params.args ?? {};

  if (WHERE_ACTIONS.has(params.action)) {
    params.args = {
      ...args,
      where: { ...(args.where ?? {}), ...whereScope },
    };
  }

  if (CREATE_ACTIONS.has(params.action) && isDirectTenantModel(params.model)) {
    if (Array.isArray(args.data)) {
      params.args = {
        ...params.args,
        data: args.data.map((row: any) => ({ ...row, tenantId })),
      };
    } else if (args.data && typeof args.data === 'object') {
      params.args = {
        ...params.args,
        data: { ...args.data, tenantId },
      };
    }
  }

  if (params.action === 'upsert' && isDirectTenantModel(params.model)) {
    params.args = {
      ...params.args,
      create: { ...(args.create ?? {}), tenantId },
    };
  }

  return params;
}
