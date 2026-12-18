import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { settleSession } from "@/lib/services/ledger.service";
import { onSessionCompleted } from "@/lib/services/gamification.service";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { force?: boolean };

  const session = await prisma.session.findUnique({
    where: { id },
    include: { chatRoom: true, cycle: { include: { chatRoom: true } }, skill: true },
  });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });

  const isParty = session.providerId === user.id || session.receiverId === user.id;
  if (!isParty) return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });

  if (session.status === "COMPLETED") {
    return NextResponse.json({ status: "COMPLETED", already: true });
  }

  const canSettle =
    session.status === "CHECKED_IN" &&
    (session.receiverId === user.id || body.force === true);

  if (!canSettle) {
    return NextResponse.json(
      { error: "ابتدا چک‌این لازم است و تایید نهایی با گیرنده مهارت است." },
      { status: 400 }
    );
  }

  await settleSession({
    sessionId: session.id,
    providerId: session.providerId,
    receiverId: session.receiverId,
    amount: session.creditAmount,
  });

  await prisma.session.update({
    where: { id },
    data: { status: "COMPLETED" },
  });

  const xp = await onSessionCompleted({
    providerId: session.providerId,
    receiverId: session.receiverId,
    cycleId: session.cycleId,
  });

  const targetRoomId = session.chatRoom?.id ?? session.cycle?.chatRoom?.id;
  if (targetRoomId) {
    await prisma.chatMessage.create({
      data: {
        roomId: targetRoomId,
        type: "SYSTEM",
        content: `جلسه ${session.skill.titleFa} تسویه شد. +${session.creditAmount} اعتبار زمان به مدرس واریز شد.`,
        metadataJson: JSON.stringify({ event: "SETTLED", amount: session.creditAmount }),
      },
    });
  }

  return NextResponse.json({ status: "COMPLETED", xp });
}
