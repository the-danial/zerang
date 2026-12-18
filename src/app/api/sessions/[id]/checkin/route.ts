import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ otp: z.string().regex(/^\d{6}$/) });

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "کد باید ۶ رقم باشد." }, { status: 400 });

  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      chatRoom: true,
      cycle: { include: { chatRoom: true } },
    },
  });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });
  if (session.providerId !== user.id) {
    return NextResponse.json({ error: "فقط مدرس کد را تایید می‌کند." }, { status: 403 });
  }
  if (session.status !== "SCHEDULED") {
    return NextResponse.json({ error: "این جلسه قبلاً چک‌این شده یا پایان یافته است." }, { status: 400 });
  }
  if (session.startOtp !== body.data.otp) {
    return NextResponse.json({ error: "کد چک‌این نادرست است." }, { status: 400 });
  }

  const autoSettleAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
  await prisma.session.update({
    where: { id },
    data: { status: "CHECKED_IN", autoSettleAt },
  });

  if (session.cycleId && session.cycle?.status === "LOCKED_ESCROW") {
    await prisma.exchangeCycle.update({
      where: { id: session.cycleId },
      data: { status: "IN_PROGRESS" },
    });
  }

  const targetRoomId = session.chatRoom?.id ?? session.cycle?.chatRoom?.id;
  if (targetRoomId) {
    await prisma.chatMessage.create({
      data: {
        roomId: targetRoomId,
        type: "SYSTEM",
        content: "کد چک‌این ۶ رقمی تایید شد و جلسه رسماً آغاز گردید.",
        metadataJson: JSON.stringify({ event: "CHECKED_IN", sessionId: session.id }),
      },
    });
  }

  return NextResponse.json({ status: "CHECKED_IN", autoSettleAt });
}
