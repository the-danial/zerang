import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { refundEscrow } from "@/lib/services/ledger.service";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { userId?: string };

  const cycle = await prisma.exchangeCycle.findUnique({
    where: { id },
    include: {
      sessions: true,
      participants: { include: { user: true } },
    },
  });
  if (!cycle) return NextResponse.json({ error: "زنجیره پیدا نشد." }, { status: 404 });

  if (cycle.status === "DEGRADED" || cycle.status === "COMPLETED") {
    return NextResponse.json({ error: "این زنجیره دیگر قابل تغییر نیست." }, { status: 400 });
  }

  const defaulterId = body.userId ?? user.id;
  const defaulter = cycle.participants.find((p) => p.userId === defaulterId);
  if (!defaulter) {
    return NextResponse.json({ error: "کاربر متخلف عضو این زنجیره نیست." }, { status: 400 });
  }

  const refunds: { userId: string; userName: string; amount: number; sessionId: string }[] = [];
  const nameMap = new Map(cycle.participants.map((p) => [p.userId, p.user.name]));

  // Keep COMPLETED legs untouched; refund ALL uncompleted legs in the broken cycle so nobody's escrow stays stranded
  for (const session of cycle.sessions) {
    if (session.status === "COMPLETED" || session.status === "CANCELLED") continue;

    const refund = await refundEscrow({
      sessionId: session.id,
      userId: session.receiverId,
      reason: `بازگشت امانت به‌دلیل نقص زنجیره (${defaulter.user.name})`,
    });
    if (refund.amount > 0) {
      refunds.push({
        userId: session.receiverId,
        userName: nameMap.get(session.receiverId) ?? "دانشجو",
        amount: refund.amount,
        sessionId: session.id,
      });
    }
    await prisma.session.update({
      where: { id: session.id },
      data: { status: "CANCELLED" },
    });
  }

  const nextTrust = Math.max(1.0, Math.round((defaulter.user.trustScore - 0.3) * 100) / 100);
  await prisma.user.update({
    where: { id: defaulterId },
    data: { trustScore: nextTrust },
  });

  await prisma.exchangeCycle.update({
    where: { id },
    data: { status: "DEGRADED" },
  });

  const room = await prisma.chatRoom.findUnique({ where: { cycleId: id } });
  if (room) {
    await prisma.chatMessage.create({
      data: {
        roomId: room.id,
        type: "SYSTEM",
        content: `عضو «${defaulter.user.name}» بدقولی کرد. جلسات تکمیل‌شده محفوظ ماندند و امانت جلسات انجام‌نشده به صاحبانشان برگشت.`,
        metadataJson: JSON.stringify({ event: "DEGRADED", defaulterId, refunds }),
      },
    });
  }

  return NextResponse.json({
    status: "DEGRADED",
    defaulterName: defaulter.user.name,
    newTrustScore: nextTrust,
    refunds,
  });
}
