import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { currentTenantStore } from '../../tenant/tenant-context';
import { RedisService } from '../../common/redis/redis.service';
import { PaymentGatewayService, PaymentIntentResult } from './payment-gateway.service';
import {
  BoardingStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  SystemRole,
  TransactionType,
} from '@prisma/client';

export interface CanteenCartItem {
  itemId: string;
  qty: number;
}

/** Roles allowed to read/top-up any student's wallet in their tenant. */
const WALLET_STAFF_ROLES = new Set<string>([
  SystemRole.SUPERADMIN,
  SystemRole.SCHOOL_ADMIN,
  SystemRole.VICE_PRINCIPAL,
]);

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly paymentGateway: PaymentGatewayService,
  ) {}

  /**
   * Initializes a digital wallet for a student.
   * Called during student enrollment or onboarding.
   */
  async initializeWallet(
    userId: string,
    tenantId: string,
    initialBalance = 0,
    dailyLimit = 0,
    nfcCardUid?: string,
  ) {
    return this.prisma.wallet.upsert({
      where: { userId },
      update: {
        dailyLimit,
        nfcCardUid: nfcCardUid ?? undefined,
        isActive: true,
      },
      create: {
        userId,
        tenantId,
        balance: initialBalance,
        dailyLimit,
        nfcCardUid: nfcCardUid ?? undefined,
        isActive: true,
      },
    });
  }

  /**
   * Ownership check for wallet reads and top-ups (IDOR fix).
   *
   * Allowed callers:
   *  - the student themselves (wallet.userId === requestingUserId)
   *  - a parent linked via ParentStudentLink
   *  - staff roles: SUPERADMIN / SCHOOL_ADMIN / VICE_PRINCIPAL
   *
   * Fails closed: no requesting user or no matching link → 403.
   * The wallet lookup itself runs under tenant middleware scope, so a
   * cross-tenant wallet id resolves to null → 404 before this check.
   */
  private async assertWalletAccess(
    walletId: string,
    requestingUserId: string | undefined,
    requestingRoles: string[],
  ) {
    if (requestingRoles.some((r) => WALLET_STAFF_ROLES.has(r))) return;

    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
      include: {
        user: {
          include: {
            studentProfile: {
              include: {
                parentLinks: { include: { parentProfile: true } },
              },
            },
          },
        },
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }
    if (!requestingUserId) {
      throw new ForbiddenException('Wallet access requires an authenticated user');
    }
    if (wallet.userId === requestingUserId) return; // student self-access

    const isLinkedParent =
      wallet.user.studentProfile?.parentLinks.some(
        (link) => link.parentProfile?.userId === requestingUserId,
      ) ?? false;

    if (!isLinkedParent) {
      throw new ForbiddenException(
        'You do not have access to this student\'s wallet',
      );
    }
  }

  /**
   * WHERE clause for student lookups that accept either a UUID
   * (id / userId) or a human studentCode. Prisma validates UUID columns
   * strictly, so UUID fields are only included when the identifier is
   * UUID-shaped — a code like 'STU-0001' must not cause a cast error.
   */
  private studentIdentifierWhere(identifier: string) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        identifier,
      );
    // Always scope to the caller's tenant: a studentCode can never resolve
    // a student belonging to another school. (studentCode is globally
    // @unique in the schema — stronger than per-tenant — but the tenant
    // predicate is still applied explicitly as defense in depth.)
    const store = currentTenantStore();
    const tenantId = store && !store.bypass ? store.tenantId : undefined;
    return {
      ...(tenantId ? { tenantId } : {}),
      OR: [
        ...(isUuid ? [{ id: identifier }, { userId: identifier }] : []),
        { studentCode: identifier },
      ],
    };
  }

  /** Milliseconds `timeZone` is ahead of UTC at `date` (wall clock as UTC minus instant). */
  private tzOffsetMs(timeZone: string, date: Date): number {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(date);
    const v = (t: string) => Number(parts.find((p) => p.type === t)!.value);
    const wallAsUtc = Date.UTC(
      v('year'),
      v('month') - 1,
      v('day'),
      v('hour') % 24,
      v('minute'),
      v('second'),
    );
    return wallAsUtc - Math.floor(date.getTime() / 1000) * 1000;
  }

  /** Start of the current day in Africa/Cairo, returned as a UTC instant. */
  private cairoDayStart(now = new Date()): Date {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const v = (t: string) => Number(parts.find((p) => p.type === t)!.value);
    const guess = Date.UTC(v('year'), v('month') - 1, v('day'));
    return new Date(guess - this.tzOffsetMs('Africa/Cairo', new Date(guess)));
  }

  /**
   * Retrieves a student's wallet. Accepts a wallet/user/studentProfile
   * UUID or a studentCode — the same identifier policy as top-up.
   */
  async getWallet(
    studentOrUserId: string,
    requestingUser: { sub?: string; roles?: string[] },
  ) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        studentOrUserId,
      );
    const walletInclude = {
      transactions: {
        orderBy: { createdAt: 'desc' as const },
        take: 10,
      },
    };

    // UUID path: wallet/user id lookup first (cheapest).
    let wallet: any = null;
    if (isUuid) {
      wallet = await this.prisma.wallet.findFirst({
        where: {
          OR: [{ userId: studentOrUserId }, { id: studentOrUserId }],
        },
        include: walletInclude,
      });
    }

    if (!wallet) {
      // StudentProfile path: UUID id or studentCode, tenant-scoped.
      const profile = await this.prisma.studentProfile.findFirst({
        where: this.studentIdentifierWhere(studentOrUserId),
        include: {
          user: { include: { wallet: { include: walletInclude } } },
        },
      });
      wallet = profile?.user?.wallet as any;
    }

    if (!wallet) {
      throw new NotFoundException(`No digital wallet found for user: ${studentOrUserId}`);
    }

    await this.assertWalletAccess(
      wallet.id,
      requestingUser?.sub,
      requestingUser?.roles ?? [],
    );

    return wallet;
  }

  /**
   * Initiates a top-up request from a parent.
   * Generates gateway payment instructions and creates a pending ledger entry.
   */
  async initiateTopUp(
    studentId: string,
    amountEGP: number,
    paymentMethod: PaymentMethod,
    requestingUserId: string,
    requestingUserRoles: string[] = [],
  ): Promise<PaymentIntentResult> {
    // 1. Locate student and wallet
    const student = await this.prisma.studentProfile.findFirst({
      where: this.studentIdentifierWhere(studentId),
      include: {
        user: { include: { wallet: true } },
        parentLinks: { include: { parentProfile: true } },
      },
    });

    if (!student) {
      throw new NotFoundException(`Student not found for identifier: ${studentId}`);
    }

    // Ownership check (IDOR fix): only the student, a linked parent,
    // or staff roles may initiate a top-up for this student.
    const isStaff = requestingUserRoles.some((r) => WALLET_STAFF_ROLES.has(r));
    const isSelf = student.userId === requestingUserId;
    const isLinkedParent = student.parentLinks.some(
      (link) => link.parentProfile?.userId === requestingUserId,
    );
    if (!isStaff && !isSelf && !isLinkedParent) {
      throw new ForbiddenException(
        'You do not have access to top up this student\'s wallet',
      );
    }

    let wallet = student.user.wallet;
    if (!wallet) {
      wallet = await this.initializeWallet(
        student.userId,
        student.tenantId,
        0,
        0,
        student.nfcCardUid ?? undefined,
      );
    }

    // 2. Request gateway intent (Paymob/Fawry/InstaPay)
    const intent = await this.paymentGateway.createPaymentIntent(
      paymentMethod,
      amountEGP,
      student.id,
      {
        studentName: `${student.user.firstNameEn || student.user.firstNameAr} ${student.user.lastNameEn || student.user.lastNameAr}`,
        walletId: wallet.id,
      },
    );

    // 3. Record PENDING double-entry ledger transaction
    await this.prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: TransactionType.CANTEEN_CREDIT,
        amount: amountEGP,
        direction: 1, // Credit
        balanceAfter: wallet.balance, // Unchanged until confirmation
        paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        gatewayRef: intent.gatewayRef,
        providerOrderId: intent.providerOrderId,
        providerTransactionId: intent.providerTransactionId,
        amountCents: intent.amountCents,
        providerStatus: 'PENDING',
        description: `Pending wallet top-up via ${paymentMethod} (${intent.gatewayRef})`,
      },
    });

    return intent;
  }

  /**
   * Processes a webhook confirmation from Paymob or Fawry.
   * Atomically credits the wallet and logs the confirmed ledger entry.
   */
  async processWebhookConfirmation(
    gatewayRef: string,
    amountEGP: number,
    rawPayload: any,
  ) {
    const transaction = await this.prisma.walletTransaction.findFirst({
      where: { gatewayRef },
      include: {
        wallet: {
          include: {
            user: {
              include: {
                studentProfile: {
                  include: {
                    parentLinks: {
                      include: { parentProfile: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!transaction) {
      this.logger.warn(`Webhook ignored: No pending transaction for gatewayRef ${gatewayRef}`);
      throw new NotFoundException(`No transaction found matching reference: ${gatewayRef}`);
    }

    // Idempotency check: Don't process twice
    if (transaction.paymentStatus === PaymentStatus.COMPLETED) {
      this.logger.log(`Webhook idempotency: Transaction ${transaction.id} already completed`);
      return { status: 'already_completed', transactionId: transaction.id };
    }

    // Only a pending top-up may be confirmed — never credit FAILED/REFUNDED rows.
    if (transaction.paymentStatus !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        `Transaction ${transaction.id} is ${transaction.paymentStatus} and cannot be confirmed`,
      );
    }

    // The credited amount comes from the pending transaction, never the
    // webhook body — a forged payload must not inflate the credit.
    const expectedAmount = new Prisma.Decimal(transaction.amount);
    if (Math.abs(amountEGP - Number(expectedAmount)) > 0.01) {
      throw new BadRequestException(
        `Webhook amount ${amountEGP} does not match pending amount ${expectedAmount}`,
      );
    }

    // Execute atomic wallet credit
    const updated = await this.prisma.$transaction(async (tx) => {
      const currentWallet = await tx.wallet.findUniqueOrThrow({
        where: { id: transaction.walletId },
      });

      const newBalance = new Prisma.Decimal(currentWallet.balance).plus(expectedAmount);

      const updatedWallet = await tx.wallet.update({
        where: { id: currentWallet.id },
        data: { balance: newBalance },
      });

      const updatedTx = await tx.walletTransaction.update({
        where: { id: transaction.id },
        data: {
          paymentStatus: PaymentStatus.COMPLETED,
          balanceAfter: newBalance,
          gatewayResponse: rawPayload,
          description: `Confirmed wallet top-up via ${transaction.paymentMethod}`,
        },
      });

      return { wallet: updatedWallet, transaction: updatedTx };
    });

    // Notify parent in real-time
    const studentUser = transaction.wallet.user;
    const studentName =
      `${studentUser.firstNameEn || studentUser.firstNameAr} ${studentUser.lastNameEn || studentUser.lastNameAr}`.trim();
    const parentIds =
      studentUser.studentProfile?.parentLinks
        .map((l) => l.parentProfile?.userId)
        .filter((id): id is string => Boolean(id)) ?? [];

    const alertMessage = `Wallet for ${studentName} successfully credited with ${expectedAmount} EGP. New balance: ${updated.wallet.balance} EGP.`;

    const eventPayload = {
      event: 'wallet_topped_up',
      studentId: studentUser.studentProfile?.id ?? studentUser.id,
      studentName,
      amount: Number(expectedAmount),
      newBalance: Number(updated.wallet.balance),
      timestamp: new Date().toISOString(),
      message: alertMessage,
    };

    await this.redis.publish('parent_notifications', JSON.stringify(eventPayload));

    return {
      success: true,
      transactionId: updated.transaction.id,
      newBalance: Number(updated.wallet.balance),
      message: alertMessage,
    };
  }

  /**
   * Processes a verified Paymob Transaction Processed Callback.
   * HMAC verification happens in PaymobProvider.verifyCallback before
   * this is called. Credits exactly once:
   *  - success=false        → mark FAILED, never credit
   *  - amount mismatch      → 400, never credit
   *  - not PENDING          → reject (COMPLETED → idempotent no-op)
   *  - providerTransactionId is @unique → replay is a no-op
   */
  async processPaymobCallback(payment: {
    providerOrderId: string;
    providerTransactionId: string;
    amountCents: number;
    success: boolean;
    raw: any;
  }) {
    // Bind strictly by provider ORDER id — never by amount or by
    // providerTransactionId (that column holds the checkout payment
    // token until the callback overwrites it with obj.id). Two pending
    // top-ups of the same amount must never be interchangeable.
    const transaction = await this.prisma.walletTransaction.findFirst({
      where: {
        OR: [
          { providerOrderId: payment.providerOrderId },
          { gatewayRef: payment.providerOrderId },
        ],
      },
      include: {
        wallet: {
          include: {
            user: {
              include: {
                studentProfile: {
                  include: {
                    parentLinks: { include: { parentProfile: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!transaction) {
      this.logger.warn(
        `Paymob callback ignored: no transaction for order ${payment.providerOrderId}`,
      );
      throw new NotFoundException(
        `No transaction found for provider order: ${payment.providerOrderId}`,
      );
    }

    const amountEGP = payment.amountCents / 100;

    // Idempotent replay: already credited by an earlier callback.
    if (transaction.paymentStatus === PaymentStatus.COMPLETED) {
      return { status: 'already_completed', transactionId: transaction.id };
    }

    // Failed payment: record provider status, never credit.
    if (!payment.success) {
      await this.prisma.walletTransaction.update({
        where: { id: transaction.id },
        data: {
          paymentStatus: PaymentStatus.FAILED,
          providerStatus: 'FAILED',
          providerTransactionId: payment.providerTransactionId,
          gatewayResponse: payment.raw as any,
        },
      });
      return { status: 'payment_failed', transactionId: transaction.id };
    }

    if (transaction.paymentStatus !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        `Transaction ${transaction.id} is ${transaction.paymentStatus} and cannot be confirmed`,
      );
    }

    // Amount must match the stored pending amount — never trust the payload.
    const expectedAmount = new Prisma.Decimal(transaction.amount);
    if (Math.abs(amountEGP - Number(expectedAmount)) > 0.01) {
      throw new BadRequestException(
        `Callback amount ${amountEGP} EGP does not match pending amount ${expectedAmount} EGP`,
      );
    }

    // Atomic credit + status flip. providerTransactionId @unique makes a
    // concurrent replay lose with P2002 → treated as already processed.
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const currentWallet = await tx.wallet.findUniqueOrThrow({
          where: { id: transaction.walletId },
        });
        const newBalance = new Prisma.Decimal(currentWallet.balance).plus(
          expectedAmount,
        );
        const updatedWallet = await tx.wallet.update({
          where: { id: transaction.walletId },
          data: { balance: newBalance },
        });
        const updatedTx = await tx.walletTransaction.update({
          where: { id: transaction.id },
          data: {
            paymentStatus: PaymentStatus.COMPLETED,
            providerStatus: 'SUCCESS',
            providerTransactionId: payment.providerTransactionId,
            gatewayResponse: payment.raw as any,
          },
        });
        return { wallet: updatedWallet, transaction: updatedTx };
      });

      this.logger.log(
        `Paymob payment confirmed: order ${payment.providerOrderId} credited ${expectedAmount} EGP`,
      );
      return {
        status: 'credited',
        transactionId: updated.transaction.id,
        newBalance: Number(updated.wallet.balance),
      };
    } catch (error: any) {
      if (error?.code === 'P2002') {
        return { status: 'already_completed', transactionId: transaction.id };
      }
      throw error;
    }
  }

  /**
   * Updates dietary restrictions and daily spending caps for a student's wallet.
   */
  async updateDietaryRestrictions(
    studentId: string,
    data: {
      dailyLimit?: number;
      blockedCategoryIds?: string[];
      blockedItemIds?: string[];
      blockedKeywords?: string[];
    },
    requestingUserId: string,
    requestingUserRoles: string[],
  ) {
    const student = await this.prisma.studentProfile.findFirst({
      where: this.studentIdentifierWhere(studentId),
      include: {
        user: { include: { wallet: true } },
        parentLinks: { include: { parentProfile: true } },
      },
    });

    if (!student) {
      throw new NotFoundException(`Student profile not found for: ${studentId}`);
    }

    const isPlatformAdmin = requestingUserRoles.includes(SystemRole.SUPERADMIN);
    const isSchoolAdmin = requestingUserRoles.includes(SystemRole.SCHOOL_ADMIN);

    if (!isPlatformAdmin && !isSchoolAdmin) {
      const isParentLinked = student.parentLinks.some(
        (link) => link.parentProfile?.userId === requestingUserId,
      );
      if (!isParentLinked) {
        throw new ForbiddenException(
          'You do not have parental authority to configure dietary restrictions for this student',
        );
      }
    }

    let wallet = student.user.wallet;
    if (!wallet) {
      wallet = await this.initializeWallet(
        student.userId,
        student.tenantId,
        0,
        data.dailyLimit ?? 0,
        student.nfcCardUid ?? undefined,
      );
    }

    const updated = await this.prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        dailyLimit: data.dailyLimit !== undefined ? data.dailyLimit : undefined,
        blockedCategoryIds: data.blockedCategoryIds ?? undefined,
        blockedItemIds: data.blockedItemIds ?? undefined,
        blockedKeywords: data.blockedKeywords ?? undefined,
      },
    });

    this.logger.log(
      `Dietary restrictions updated for student ${student.studentCode}: categories=[${updated.blockedCategoryIds}], items=[${updated.blockedItemIds}], keywords=[${updated.blockedKeywords}]`,
    );

    return {
      success: true,
      walletId: updated.id,
      dailyLimit: Number(updated.dailyLimit),
      blockedCategoryIds: updated.blockedCategoryIds,
      blockedItemIds: updated.blockedItemIds,
      blockedKeywords: updated.blockedKeywords,
    };
  }

  /**
   * Process a student NFC card tap at the school canteen POS terminal.
   *
   * Execution Flow:
   * 1. Resolve studentNfcUid to student's active Wallet & StudentProfile.
   * 2. Validate Dietary Restrictions (throws 403 Forbidden: Parent restricted this item).
   * 3. Calculate total cost and check item availability.
   * 4. Enforce daily spending limit (dailyLimit).
   * 5. Atomically deduct balance, insert CanteenTransaction, lines, and WalletTransaction.
   * 6. Emit real-time WebSocket/Redis notification to parent.
   */
  async processCanteenTransaction(
    studentNfcUid: string,
    items: CanteenCartItem[],
    operatorId?: string,
    idempotencyKey?: string,
  ) {
    if (!items || items.length === 0) {
      throw new BadRequestException('Cannot process empty canteen cart');
    }

    // ── 0. Validate cart shape ──────────────────────────────────────
    // Quantity must be an integer in [1, 100]; duplicates are merged so the
    // catalog lookup and totals stay correct.
    const MAX_LINE_QTY = 100;
    const qtyByItem = new Map<string, number>();
    for (const cartItem of items) {
      if (
        !Number.isInteger(cartItem.qty) ||
        cartItem.qty < 1 ||
        cartItem.qty > MAX_LINE_QTY
      ) {
        throw new BadRequestException(
          `Invalid quantity ${cartItem.qty} for item ${cartItem.itemId}: must be an integer between 1 and ${MAX_LINE_QTY}`,
        );
      }
      qtyByItem.set(
        cartItem.itemId,
        (qtyByItem.get(cartItem.itemId) ?? 0) + cartItem.qty,
      );
    }
    const mergedItems: CanteenCartItem[] = [...qtyByItem.entries()].map(
      ([itemId, qty]) => ({ itemId, qty }),
    );
    for (const merged of mergedItems) {
      if (merged.qty > MAX_LINE_QTY) {
        throw new BadRequestException(
          `Invalid total quantity ${merged.qty} for item ${merged.itemId}: exceeds ${MAX_LINE_QTY}`,
        );
      }
    }

    // ── 1. Resolve Student & Wallet ─────────────────────────────────
    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ nfcCardUid: studentNfcUid }, { user: { wallet: { nfcCardUid: studentNfcUid } } }],
      },
      include: {
        user: { include: { wallet: true } },
        parentLinks: { include: { parentProfile: true } },
      },
    });

    if (!student || !student.user) {
      throw new NotFoundException(`No student found for NFC UID: ${studentNfcUid}`);
    }

    let wallet = student.user.wallet;
    if (!wallet) {
      wallet = await this.initializeWallet(
        student.userId,
        student.tenantId,
        0,
        0,
        studentNfcUid,
      );
    }

    if (!wallet.isActive) {
      throw new BadRequestException('Student canteen wallet is disabled or suspended');
    }

    // ── 1b. Idempotency: a repeated key returns the original purchase ──
    if (idempotencyKey) {
      const existing = await this.findCanteenPurchaseByKey(
        student.tenantId,
        idempotencyKey,
      );
      if (existing) {
        return existing;
      }
    }

    // ── 2. Fetch Catalog Items & Verify Dietary Restrictions ─────────
    const itemIds = mergedItems.map((i) => i.itemId);
    const catalogItems = await this.prisma.canteenItem.findMany({
      where: { id: { in: itemIds }, tenantId: student.tenantId },
      include: { category: true },
    });

    if (catalogItems.length !== itemIds.length) {
      throw new NotFoundException('One or more requested items do not exist in the canteen menu');
    }

    const itemMap = new Map(catalogItems.map((item) => [item.id, item]));

    for (const cartItem of mergedItems) {
      const catalogItem = itemMap.get(cartItem.itemId)!;

      if (!catalogItem.isAvailable) {
        throw new BadRequestException(`Item "${catalogItem.nameEn}" is currently out of stock`);
      }

      // Check Category Restriction
      if (wallet.blockedCategoryIds.includes(catalogItem.categoryId)) {
        throw new ForbiddenException(
          `Parent restricted this item: "${catalogItem.nameEn}" (Category "${catalogItem.category.nameEn}" is blocked)`,
        );
      }

      // Check Specific Item Restriction
      if (wallet.blockedItemIds.includes(catalogItem.id)) {
        throw new ForbiddenException(
          `Parent restricted this item: "${catalogItem.nameEn}"`,
        );
      }

      // Check Dietary Allergens / Keywords (e.g. "Soda", "Peanuts", "Gluten")
      const lowerName = `${catalogItem.nameEn} ${catalogItem.nameAr}`.toLowerCase();
      const allergens = (catalogItem.allergens || []).map((a) => a.toLowerCase());

      for (const keyword of wallet.blockedKeywords) {
        const lowerKeyword = keyword.trim().toLowerCase();
        const matchesName = lowerName.includes(lowerKeyword);
        const matchesAllergen = allergens.some((a) => a.includes(lowerKeyword));

        if (matchesName || matchesAllergen) {
          throw new ForbiddenException(
            `Parent restricted this item: "${catalogItem.nameEn}" (Contains restricted allergen: "${keyword}")`,
          );
        }
      }
    }

    // ── 3. Calculate Total Order Cost ──────────────────────────────
    let totalCost = new Prisma.Decimal(0);
    const lineComputations: Array<{
      itemId: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
      itemName: string;
    }> = [];

    for (const cartItem of mergedItems) {
      const catalogItem = itemMap.get(cartItem.itemId)!;
      const lineTotal = new Prisma.Decimal(catalogItem.price).mul(cartItem.qty);
      totalCost = totalCost.plus(lineTotal);
      lineComputations.push({
        itemId: catalogItem.id,
        quantity: cartItem.qty,
        unitPrice: catalogItem.price,
        lineTotal,
        itemName: catalogItem.nameEn,
      });
    }

    // Prices always come from the database rows — never the request.
    if (totalCost.lte(0)) {
      throw new BadRequestException('Purchase total must be greater than zero');
    }

    // ── 4+5. Serializable transaction: checks, conditional atomic debit,
    //         daily counter, and ledger writes commit or roll back together ──
    const itemSummary = lineComputations
      .map((l) => `${l.quantity}x ${l.itemName}`)
      .join(', ');

    // Every loop path assigns result, returns early, or throws — the
    // definite-assignment assertion is safe here.
    let result!: {
      wallet: any;
      canteenTx: any;
      walletTx: any;
      newBalance: Prisma.Decimal;
    };

    // Serializable conflicts (P2034) are transient — retry a few times with
    // backoff before surfacing a 409 to the POS operator.
    const MAX_SERIALIZATION_RETRIES = 3;
    for (let attempt = 0; attempt <= MAX_SERIALIZATION_RETRIES; attempt++) {
      if (attempt > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, 50 * attempt + Math.floor(Math.random() * 50)),
        );
      }
      try {
        result = await this.prisma.$transaction(
        async (tx) => {
          // Stock decrement first: conditional atomic update per tracked
          // item. count === 0 means insufficient stock — the whole
          // transaction rolls back before any wallet mutation.
          for (const line of lineComputations) {
            const catalogItem = itemMap.get(line.itemId)!;
            if (catalogItem.stockCount == null) continue;
            const { count } = await tx.canteenItem.updateMany({
              where: {
                id: line.itemId,
                stockCount: { gte: line.quantity },
              },
              data: { stockCount: { decrement: line.quantity } },
            });
            if (count === 0) {
              throw new ConflictException(
                `Item "${catalogItem.nameEn}" is out of stock`,
              );
            }
          }

          const currentWallet = await tx.wallet.findUniqueOrThrow({
            where: { id: wallet.id },
          });

          // Daily counter lives on the wallet row and resets inside this
          // same transaction when the date changed — never a separate request.
          // Day boundary is Africa/Cairo so "today" matches the school's
          // local day regardless of the server's timezone.
          const today = this.cairoDayStart();
          const spentToday =
            currentWallet.dailySpentDate && currentWallet.dailySpentDate >= today
              ? new Prisma.Decimal(currentWallet.dailySpent)
              : new Prisma.Decimal(0);

          const currentBalance = new Prisma.Decimal(currentWallet.balance);
          const dailyLimit = new Prisma.Decimal(currentWallet.dailyLimit);

          if (currentBalance.lt(totalCost)) {
            throw new ConflictException(
              `Insufficient wallet balance. Required: ${totalCost} EGP, Available: ${currentBalance} EGP`,
            );
          }
          if (
            dailyLimit.gt(0) &&
            spentToday.plus(totalCost).gt(dailyLimit)
          ) {
            throw new ConflictException(
              `Purchase of ${totalCost} EGP exceeds daily spending limit of ${dailyLimit} EGP. Spent today: ${spentToday} EGP.`,
            );
          }

          // Conditional atomic debit: the balance guard is in the WHERE
          // clause, so concurrent purchases cannot both pass the check.
          const { count } = await tx.wallet.updateMany({
            where: { id: currentWallet.id, balance: { gte: totalCost } },
            data: { balance: { decrement: totalCost } },
          });

          if (count === 0) {
            // Lost a race — re-read once to report the real reason.
            const fresh = await tx.wallet.findUniqueOrThrow({
              where: { id: currentWallet.id },
            });
            const freshSpent =
              fresh.dailySpentDate && fresh.dailySpentDate >= today
                ? new Prisma.Decimal(fresh.dailySpent)
                : new Prisma.Decimal(0);
            const freshLimit = new Prisma.Decimal(fresh.dailyLimit);
            if (new Prisma.Decimal(fresh.balance).lt(totalCost)) {
              throw new ConflictException(
                `Insufficient wallet balance. Required: ${totalCost} EGP, Available: ${fresh.balance} EGP`,
              );
            }
            throw new ConflictException(
              `Purchase of ${totalCost} EGP exceeds daily spending limit of ${freshLimit} EGP. Spent today: ${freshSpent} EGP.`,
            );
          }

          // Daily counter: absolute set (resets when the date changed).
          await tx.wallet.update({
            where: { id: currentWallet.id },
            data: {
              dailySpent: spentToday.plus(totalCost),
              dailySpentDate: today,
            },
          });

          const newBalance = currentBalance.minus(totalCost);

          // Insert CanteenTransaction
          const canteenTx = await tx.canteenTransaction.create({
            data: {
              tenantId: student.tenantId,
              studentProfileId: student.id,
              totalAmount: totalCost,
              operatorId:
                operatorId &&
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                  operatorId,
                )
                  ? operatorId
                  : undefined,
              idempotencyKey: idempotencyKey || undefined,
              lineItems: {
                create: lineComputations.map((line) => ({
                  itemId: line.itemId,
                  quantity: line.quantity,
                  unitPrice: line.unitPrice,
                  lineTotal: line.lineTotal,
                })),
              },
            },
          });

          // Insert Double-Entry WalletTransaction (Debit)
          const walletTx = await tx.walletTransaction.create({
            data: {
              walletId: currentWallet.id,
              type: TransactionType.CANTEEN_DEBIT,
              amount: totalCost,
              direction: -1, // Debit
              balanceAfter: newBalance,
              paymentMethod: PaymentMethod.NFC_WALLET,
              paymentStatus: PaymentStatus.COMPLETED,
              canteenTxId: canteenTx.id,
              description: `Canteen POS purchase: ${itemSummary}`,
            },
          });

          return {
            wallet: currentWallet,
            canteenTx,
            walletTx,
            newBalance,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
        break; // committed — do NOT run another attempt
      } catch (error: any) {
        // Concurrent writers on the same wallet row — retry with backoff;
        // only surface 409 once retries are exhausted.
        if (error?.code === 'P2034') {
          if (attempt === MAX_SERIALIZATION_RETRIES) {
            throw new ConflictException(
              'Concurrent purchase conflict — please retry',
            );
          }
          continue;
        }
        // Lost an idempotency-key race: the winner's row already exists.
        if (error?.code === 'P2002' && idempotencyKey) {
          const existing = await this.findCanteenPurchaseByKey(
            student.tenantId,
            idempotencyKey,
          );
          if (existing) {
            return existing;
          }
        }
        throw error;
      }
    }

    // ── 6. Real-Time Alert to Parent via Redis Pub/Sub ──────────────
    const studentName =
      `${student.user.firstNameEn || student.user.firstNameAr} ${student.user.lastNameEn || student.user.lastNameAr}`.trim();
    const alertMessage = `${studentName} just bought ${itemSummary} for ${totalCost} EGP at the Canteen. New Balance: ${result.newBalance} EGP.`;

    const parentUserIds = student.parentLinks
      .map((l) => l.parentProfile?.userId)
      .filter((id): id is string => Boolean(id));

    const notificationPayload = {
      event: 'canteen_purchase',
      studentId: student.id,
      studentName,
      items: lineComputations,
      totalAmount: Number(totalCost),
      newBalance: Number(result.newBalance),
      timestamp: new Date().toISOString(),
      parentUserIds,
      message: alertMessage,
    };

    await this.redis.publish('parent_notifications', JSON.stringify(notificationPayload));
    await this.redis.publish('logistics:canteen_events', JSON.stringify(notificationPayload));

    this.logger.log(
      `Canteen Purchase complete: ${studentName} spent ${totalCost} EGP (Balance: ${result.newBalance} EGP)`,
    );

    return {
      success: true,
      transactionId: result.canteenTx.id,
      totalAmount: Number(totalCost),
      newBalance: Number(result.newBalance),
      items: lineComputations,
      message: alertMessage,
    };
  }

  /**
   * Returns the already-committed purchase for an idempotency key, or null.
   * Used for the fast-path check and for P2002 race losers.
   */
  private async findCanteenPurchaseByKey(tenantId: string, idempotencyKey: string) {
    const existing = await this.prisma.canteenTransaction.findFirst({
      where: { tenantId, idempotencyKey },
      include: {
        lineItems: { include: { item: true } },
      },
    });
    if (!existing) {
      return null;
    }
    const walletTx = await this.prisma.walletTransaction.findFirst({
      where: { canteenTxId: existing.id },
      orderBy: { createdAt: 'desc' },
    });
    return {
      success: true,
      duplicate: true,
      transactionId: existing.id,
      totalAmount: Number(existing.totalAmount),
      newBalance: walletTx ? Number(walletTx.balanceAfter) : null,
      items: existing.lineItems.map((line: any) => ({
        itemId: line.itemId,
        itemName: line.item?.nameEn ?? line.itemId,
        quantity: line.quantity,
        unitPrice: Number(line.unitPrice),
        lineTotal: Number(line.lineTotal),
      })),
      message: 'Duplicate request — this purchase was already processed.',
    };
  }
}
