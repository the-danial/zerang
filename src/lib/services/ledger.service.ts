import { prisma } from "../prisma";

export type Bucket = "AVAILABLE" | "ESCROW";

export async function getBalances(userId: string) {
  const rows = await prisma.ledgerEntry.groupBy({
    by: ["bucket"],
    where: { userId },
    _sum: { delta: true },
  });
  let available = 0;
  let escrow = 0;
  for (const row of rows) {
    const sum = row._sum.delta ?? 0;
    if (row.bucket === "AVAILABLE") available = sum;
    if (row.bucket === "ESCROW") escrow = sum;
  }
  return {
    available: round2(available),
    escrow: round2(escrow),
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export class LedgerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LedgerError";
  }
}

/**
 * Lock credits into escrow for a session.
 * Moves `amount` from AVAILABLE to ESCROW atomically.
 * Allows spending down to the user's creditLimit (starter overdraft, default -1).
 */
export async function lockEscrow(params: {
  userId: string;
  sessionId: string;
  amount: number;
  description: string;
  idempotencyKey: string;
}) {
  const amount = round2(params.amount);
  if (amount <= 0) throw new LedgerError("مبلغ نامعتبر است");

  return prisma.$transaction(async (tx) => {
    const existing = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existing) return { alreadyApplied: true as const };

    const user = await tx.user.findUniqueOrThrow({ where: { id: params.userId } });
    const sums = await tx.ledgerEntry.groupBy({
      by: ["bucket"],
      where: { userId: params.userId },
      _sum: { delta: true },
    });
    const available =
      sums.find((s) => s.bucket === "AVAILABLE")?._sum.delta ?? 0;

    if (available - amount < user.creditLimit - 1e-9) {
      throw new LedgerError("اعتبار کافی نیست؛ حتی با سقف شروع هم این جلسه قابل قفل نیست.");
    }

    await tx.ledgerEntry.create({
      data: {
        userId: params.userId,
        sessionId: params.sessionId,
        bucket: "AVAILABLE",
        delta: -amount,
        entryType: "ESCROW_LOCK",
        description: params.description,
        idempotencyKey: params.idempotencyKey,
      },
    });
    await tx.ledgerEntry.create({
      data: {
        userId: params.userId,
        sessionId: params.sessionId,
        bucket: "ESCROW",
        delta: amount,
        entryType: "ESCROW_LOCK",
        description: params.description,
        idempotencyKey: `${params.idempotencyKey}:escrow`,
      },
    });

    return { alreadyApplied: false as const };
  });
}

/**
 * Settle a completed leg: release receiver's escrow to provider's available balance.
 */
export async function settleSession(params: {
  sessionId: string;
  providerId: string;
  receiverId: string;
  amount: number;
}) {
  const amount = round2(params.amount);
  const key = `settle:${params.sessionId}`;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey: key },
    });
    if (existing) return { alreadyApplied: true as const };

    const escrowSum = await tx.ledgerEntry.aggregate({
      where: {
        userId: params.receiverId,
        sessionId: params.sessionId,
        bucket: "ESCROW",
      },
      _sum: { delta: true },
    });
    const held = escrowSum._sum.delta ?? 0;
    if (held + 1e-9 < amount) {
      throw new LedgerError("امانت این جلسه برای تسویه کافی نیست.");
    }

    await tx.ledgerEntry.create({
      data: {
        userId: params.receiverId,
        sessionId: params.sessionId,
        bucket: "ESCROW",
        delta: -amount,
        entryType: "SESSION_SETTLE",
        description: "آزادسازی امانت پس از تکمیل جلسه",
        idempotencyKey: key,
      },
    });
    await tx.ledgerEntry.create({
      data: {
        userId: params.providerId,
        sessionId: params.sessionId,
        bucket: "AVAILABLE",
        delta: amount,
        entryType: "SESSION_SETTLE",
        description: "دریافت اعتبار تدریس",
        idempotencyKey: `${key}:provider`,
      },
    });

    return { alreadyApplied: false as const };
  });
}

/**
 * Refund unreleased escrow for a session back to the payer (receiver).
 */
export async function refundEscrow(params: {
  sessionId: string;
  userId: string;
  reason: string;
}) {
  const key = `refund:${params.sessionId}:${params.userId}`;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.ledgerEntry.findUnique({
      where: { idempotencyKey: key },
    });
    if (existing) return { alreadyApplied: true as const, amount: 0 };

    const escrowSum = await tx.ledgerEntry.aggregate({
      where: {
        userId: params.userId,
        sessionId: params.sessionId,
        bucket: "ESCROW",
      },
      _sum: { delta: true },
    });
    const held = round2(escrowSum._sum.delta ?? 0);
    if (held <= 0) return { alreadyApplied: false as const, amount: 0 };

    await tx.ledgerEntry.create({
      data: {
        userId: params.userId,
        sessionId: params.sessionId,
        bucket: "ESCROW",
        delta: -held,
        entryType: "ESCROW_REFUND",
        description: params.reason,
        idempotencyKey: key,
      },
    });
    await tx.ledgerEntry.create({
      data: {
        userId: params.userId,
        sessionId: params.sessionId,
        bucket: "AVAILABLE",
        delta: held,
        entryType: "ESCROW_REFUND",
        description: params.reason,
        idempotencyKey: `${key}:avail`,
      },
    });

    return { alreadyApplied: false as const, amount: held };
  });
}
