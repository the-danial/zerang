import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBalances } from "@/lib/services/ledger.service";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const [balances, entries] = await Promise.all([
    getBalances(user.id),
    prisma.ledgerEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);
  return NextResponse.json({
    balances,
    creditLimit: user.creditLimit,
    entries,
  });
}
