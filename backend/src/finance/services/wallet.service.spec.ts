import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { PaymentStatus, SystemRole } from '@prisma/client';

const WALLET_ID = '11111111-1111-1111-1111-111111111111';
const STUDENT_USER_ID = 'u-student';
const PARENT_USER_ID = 'u-parent';
const OTHER_USER_ID = 'u-other';

function makeWallet(overrides: any = {}) {
  return {
    id: WALLET_ID,
    userId: STUDENT_USER_ID,
    balance: 100,
    dailyLimit: 50,
    blockedCategoryIds: [],
    transactions: [],
    user: {
      studentProfile: {
        parentLinks: [
          { parentProfile: { userId: PARENT_USER_ID } },
        ],
      },
    },
    ...overrides,
  };
}

function makeService(walletForAccessCheck: any) {
  const prisma: any = {
    wallet: {
      // getWallet resolution path
      findFirst: jest.fn().mockResolvedValue(makeWallet()),
      findUnique: jest
        .fn()
        .mockResolvedValue(walletForAccessCheck ?? makeWallet()),
    },
    studentProfile: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue(null),
    },
  };
  const service = new WalletService(prisma as any, {} as any, {} as any);
  return { service, prisma };
}

describe('WalletService.getWallet ownership checks', () => {
  it('allows the student themselves', async () => {
    const { service } = makeService(makeWallet());
    const wallet = await service.getWallet(WALLET_ID, {
      sub: STUDENT_USER_ID,
      roles: [SystemRole.STUDENT],
    });
    expect(wallet.id).toBe(WALLET_ID);
  });

  it('allows a linked parent', async () => {
    const { service } = makeService(makeWallet());
    const wallet = await service.getWallet(WALLET_ID, {
      sub: PARENT_USER_ID,
      roles: [SystemRole.PARENT],
    });
    expect(wallet.id).toBe(WALLET_ID);
  });

  it('allows staff roles without a parent link', async () => {
    const { service, prisma } = makeService(makeWallet());
    const wallet = await service.getWallet(WALLET_ID, {
      sub: OTHER_USER_ID,
      roles: [SystemRole.SCHOOL_ADMIN],
    });
    expect(wallet.id).toBe(WALLET_ID);
    // Staff bypass short-circuits before the access-check query.
    expect(prisma.wallet.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an unrelated same-tenant user (IDOR)', async () => {
    const { service } = makeService(makeWallet());
    await expect(
      service.getWallet(WALLET_ID, {
        sub: OTHER_USER_ID,
        roles: [SystemRole.TEACHER],
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects when there is no requesting user', async () => {
    const { service } = makeService(makeWallet());
    await expect(
      service.getWallet(WALLET_ID, { sub: undefined, roles: [] }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects a parent linked to a different student', async () => {
    const other = makeWallet({
      user: { studentProfile: { parentLinks: [] } },
    });
    const { service } = makeService(other);
    await expect(
      service.getWallet(WALLET_ID, {
        sub: PARENT_USER_ID,
        roles: [SystemRole.PARENT],
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('resolves a studentCode to the student wallet (same tenant)', async () => {
    const { service, prisma } = makeService(null);
    prisma.wallet.findFirst.mockResolvedValue(null);
    prisma.studentProfile.findFirst.mockResolvedValue({
      user: { wallet: makeWallet() },
    });
    const wallet = await service.getWallet('STU-0001', {
      sub: PARENT_USER_ID,
      roles: [SystemRole.PARENT],
    });
    expect(wallet.id).toBe(WALLET_ID);
    // Non-UUID input must not query UUID wallet columns.
    expect(prisma.wallet.findFirst).not.toHaveBeenCalled();
    const where = prisma.studentProfile.findFirst.mock.calls[0][0].where;
    expect(where.OR).toEqual([{ studentCode: 'STU-0001' }]);
  });

  it('returns 404 for a studentCode that resolves to nothing (other tenant / garbage)', async () => {
    const { service, prisma } = makeService(null);
    prisma.wallet.findFirst.mockResolvedValue(null);
    prisma.studentProfile.findFirst.mockResolvedValue(null);
    await expect(
      service.getWallet('STU-9999', { sub: PARENT_USER_ID, roles: [SystemRole.PARENT] }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.getWallet('!!!garbage!!!', { sub: PARENT_USER_ID, roles: [SystemRole.PARENT] }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws NotFound when the wallet does not exist in tenant scope', async () => {
    const { service } = makeService(null);
    // getWallet resolution returns null and profile fallback returns null
    const prismaless = service as any;
    prismaless['prisma'].wallet.findFirst.mockResolvedValue(null);
    prismaless['prisma'].studentProfile.findUnique.mockResolvedValue(null);
    await expect(
      service.getWallet('missing', { sub: OTHER_USER_ID, roles: [] }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('WalletService.initiateTopUp ownership + identifier handling', () => {
  const TOPUP_STUDENT = {
    id: 'sp-1',
    userId: STUDENT_USER_ID,
    tenantId: 't-1',
    nfcCardUid: null,
    studentCode: 'STU-0001',
    user: {
      wallet: { id: WALLET_ID, balance: 0 },
      firstNameEn: 'Test',
      lastNameEn: 'Student',
    },
    parentLinks: [{ parentProfile: { userId: PARENT_USER_ID } }],
  };

  function makeTopUpService(student: any) {
    const prisma: any = {
      studentProfile: { findFirst: jest.fn().mockResolvedValue(student) },
    };
    const service = new WalletService(prisma, {} as any, {} as any);
    return { service, prisma };
  }

  it('rejects a parent who is not linked to the student (403)', async () => {
    const { service } = makeTopUpService(TOPUP_STUDENT);
    await expect(
      service.initiateTopUp(
        'sp-1',
        10,
        'PAYMOB_CARD' as any,
        OTHER_USER_ID,
        [SystemRole.PARENT],
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an admin of another school as NotFound — tenant-scoped lookup returns null', async () => {
    // The tenant middleware scopes studentProfile.findFirst to the caller's
    // tenant, so a foreign school's admin gets null → 404, never data.
    const { service } = makeTopUpService(null);
    await expect(
      service.initiateTopUp(
        'sp-1',
        10,
        'PAYMOB_CARD' as any,
        OTHER_USER_ID,
        [SystemRole.SCHOOL_ADMIN],
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('accepts a non-UUID studentCode without a Prisma UUID cast error', async () => {
    const { service, prisma } = makeTopUpService(null);
    await expect(
      service.initiateTopUp(
        'STU-0001',
        10,
        'PAYMOB_CARD' as any,
        PARENT_USER_ID,
        [SystemRole.PARENT],
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    // UUID fields are excluded from the OR clause for non-UUID input.
    const where = prisma.studentProfile.findFirst.mock.calls[0][0].where;
    expect(where.OR).toEqual([{ studentCode: 'STU-0001' }]);
  });

  it('UUID identifiers still query id, userId and studentCode', async () => {
    const { service, prisma } = makeTopUpService(null);
    const uuid = '123e4567-e89b-42d3-a456-426614174000';
    await expect(
      service.initiateTopUp(
        uuid,
        10,
        'PAYMOB_CARD' as any,
        PARENT_USER_ID,
        [SystemRole.PARENT],
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    const where = prisma.studentProfile.findFirst.mock.calls[0][0].where;
    expect(where.OR).toHaveLength(3);
  });
});

function makeWebhookTransaction(overrides: any = {}) {
  return {
    id: 'tx-1',
    walletId: WALLET_ID,
    amount: 50,
    paymentStatus: PaymentStatus.PENDING,
    paymentMethod: 'PAYMOB_CARD',
    wallet: {
      id: WALLET_ID,
      balance: 100,
      user: {
        firstNameEn: 'Test',
        lastNameEn: 'Student',
        studentProfile: { id: 'sp-1', parentLinks: [] },
      },
    },
    ...overrides,
  };
}

function makeWebhookService(transaction: any) {
  const prisma: any = {
    walletTransaction: {
      findFirst: jest.fn().mockResolvedValue(transaction),
    },
    $transaction: jest.fn(),
  };
  const redis: any = { publish: jest.fn().mockResolvedValue(1) };
  const service = new WalletService(prisma, redis, {} as any);
  return { service, prisma };
}

describe('WalletService.processPaymobCallback', () => {
  const PAYMENT = {
    providerOrderId: '4778239',
    providerTransactionId: '2556706',
    amountCents: 5000, // 50 EGP
    success: true,
    raw: {},
  };

  function makeCallbackService(transaction: any) {
    const prisma: any = {
      walletTransaction: {
        findFirst: jest.fn().mockResolvedValue(transaction),
        update: jest.fn().mockResolvedValue({ id: 'tx-1' }),
      },
      $transaction: jest.fn(),
    };
    const service = new WalletService(prisma, {} as any, {} as any);
    return { service, prisma };
  }

  function pendingTx(overrides: any = {}) {
    return {
      id: 'tx-1',
      walletId: WALLET_ID,
      amount: 50,
      paymentStatus: PaymentStatus.PENDING,
      wallet: { id: WALLET_ID, balance: 100 },
      ...overrides,
    };
  }

  it('credits exactly once on a valid successful callback', async () => {
    const { service, prisma } = makeCallbackService(pendingTx());
    const txMock: any = {
      wallet: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: WALLET_ID, balance: 100 }),
        update: jest.fn().mockResolvedValue({ id: WALLET_ID, balance: 150 }),
      },
      walletTransaction: { update: jest.fn().mockResolvedValue({ id: 'tx-1' }) },
    };
    prisma.$transaction.mockImplementation(async (cb: any) => cb(txMock));

    const result = await service.processPaymobCallback(PAYMENT);
    expect(result.status).toBe('credited');
    expect(result.newBalance).toBe(150);
    expect(txMock.walletTransaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          paymentStatus: PaymentStatus.COMPLETED,
          providerTransactionId: '2556706',
        }),
      }),
    );
  });

  it('replay of the same callback does not credit twice', async () => {
    const { service, prisma } = makeCallbackService(
      pendingTx({ paymentStatus: PaymentStatus.COMPLETED }),
    );
    const result = await service.processPaymobCallback(PAYMENT);
    expect(result.status).toBe('already_completed');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a callback whose amount does not match the pending transaction', async () => {
    const { service, prisma } = makeCallbackService(pendingTx());
    await expect(
      service.processPaymobCallback({ ...PAYMENT, amountCents: 999999 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('success=false marks the transaction FAILED and never credits', async () => {
    const { service, prisma } = makeCallbackService(pendingTx());
    const result = await service.processPaymobCallback({ ...PAYMENT, success: false });
    expect(result.status).toBe('payment_failed');
    expect(prisma.walletTransaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ paymentStatus: PaymentStatus.FAILED }),
      }),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('binds the callback to providerOrderId only — never amount or providerTransactionId', async () => {
    const { service, prisma } = makeCallbackService(pendingTx());
    prisma.$transaction.mockImplementation(async (cb: any) => cb({
      wallet: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: WALLET_ID, balance: 100 }),
        update: jest.fn().mockResolvedValue({ id: WALLET_ID, balance: 150 }),
      },
      walletTransaction: { update: jest.fn().mockResolvedValue({ id: 'tx-1' }) },
    }));
    await service.processPaymobCallback(PAYMENT);
    const where = prisma.walletTransaction.findFirst.mock.calls[0][0].where;
    // Two pending top-ups of the same amount must not be interchangeable:
    // the lookup keys on the provider order id only.
    expect(where.OR).toEqual([
      { providerOrderId: '4778239' },
      { gatewayRef: '4778239' },
    ]);
    expect(JSON.stringify(where)).not.toContain('providerTransactionId');
    expect(JSON.stringify(where)).not.toContain('amount');
  });

  it('rejects a callback for a non-PENDING transaction', async () => {
    const { service, prisma } = makeCallbackService(
      pendingTx({ paymentStatus: PaymentStatus.FAILED }),
    );
    await expect(service.processPaymobCallback(PAYMENT)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('WalletService.processWebhookConfirmation', () => {
  it('rejects when the webhook amount does not match the pending transaction', async () => {
    const { service, prisma } = makeWebhookService(makeWebhookTransaction());
    await expect(
      service.processWebhookConfirmation('ref-1', 999999, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects confirming a non-pending transaction', async () => {
    const { service, prisma } = makeWebhookService(
      makeWebhookTransaction({ paymentStatus: PaymentStatus.FAILED }),
    );
    await expect(
      service.processWebhookConfirmation('ref-1', 50, {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('credits the recorded pending amount, not a forged payload amount', async () => {
    const txMock: any = {
      wallet: {
        findUniqueOrThrow: jest
          .fn()
          .mockResolvedValue({ id: WALLET_ID, balance: 100 }),
        update: jest
          .fn()
          .mockImplementation(({ data }: any) =>
            Promise.resolve({ id: WALLET_ID, balance: data.balance }),
          ),
      },
      walletTransaction: {
        update: jest.fn().mockResolvedValue({ id: 'tx-1' }),
      },
    };
    const { service, prisma } = makeWebhookService(makeWebhookTransaction());
    prisma.$transaction.mockImplementation(async (cb: any) => cb(txMock));

    const result = await service.processWebhookConfirmation('ref-1', 50, {});

    expect(result.success).toBe(true);
    // 100 balance + 50 recorded amount — the payload cannot inflate it.
    expect(txMock.wallet.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ balance: expect.anything() }),
      }),
    );
    const credited = txMock.wallet.update.mock.calls[0][0].data.balance;
    expect(Number(credited)).toBe(150);
    expect(txMock.walletTransaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ paymentStatus: PaymentStatus.COMPLETED }),
      }),
    );
  });
});
