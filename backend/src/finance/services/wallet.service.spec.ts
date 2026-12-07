import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { PaymentStatus, SystemRole } from '@prisma/client';

const WALLET_ID = 'w-1';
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
    studentProfile: { findUnique: jest.fn().mockResolvedValue(null) },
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
