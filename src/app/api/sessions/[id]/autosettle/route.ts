import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { settleSession } from "@/lib/services/ledger.service";
import { onSessionCompleted } from "@/lib/services/gamification.service";

/** Demo button: pretend 72 hours passed after check-in. */
export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: { skill: true, chatRoom: true, cycle: { include: { chatRoom: true } } },
  });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });
  if (session.providerId !== user.id && session.receiverId !== user.id) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  if (session.status !== "CHECKED_IN") {
    return NextResponse.json({ error: "فقط بعد از چک‌این قابل شبیه‌سازی است." }, { status: 400 });
  }

  await settleSession({
    sessionId: session.id,
    providerId: session.providerId,
    receiverId: session.receiverId,
    amount: session.creditAmount,
  });
  await prisma.session.update({ where: { id }, data: { status: "COMPLETED" } });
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
        content: `۷۲ ساعت بدون اعتراض برای جلسه «${session.skill.titleFa}» گذشت. +${session.creditAmount} اعتبار خودکار آزاد شد.`,
        metadataJson: JSON.stringify({ event: "AUTO_SETTLE", amount: session.creditAmount }),
      },
    });
  }
  return NextResponse.json({ status: "COMPLETED", xp, simulated: true });
}
