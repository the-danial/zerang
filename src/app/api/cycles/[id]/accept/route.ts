import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lockEscrow, refundEscrow } from "@/lib/services/ledger.service";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;

  const cycle = await prisma.exchangeCycle.findUnique({
    where: { id },
    include: {
      participants: { include: { user: true } },
      sessions: { include: { skill: true } },
    },
  });
  if (!cycle) return NextResponse.json({ error: "زنجیره پیدا نشد." }, { status: 404 });

  const me = cycle.participants.find((p) => p.userId === user.id);
  if (!me) return NextResponse.json({ error: "عضو این زنجیره نیستید." }, { status: 403 });

  await prisma.cycleParticipant.update({
    where: { id: me.id },
    data: { accepted: true, acceptedAt: new Date() },
  });

  const fresh = await prisma.cycleParticipant.findMany({ where: { cycleId: id } });
  const allAccepted = fresh.every((p) => p.accepted);

  if (!allAccepted || cycle.status !== "PROPOSED") {
    return NextResponse.json({
      status: allAccepted ? cycle.status : "PROPOSED",
      locked: false,
      acceptedCount: fresh.filter((p) => p.accepted).length,
      totalCount: fresh.length,
    });
  }

  const ordered = orderParticipants(
    fresh.map((p) => p.userId),
    cycle.sessions
  );

  const lockedSessions: { sessionId: string; userId: string }[] = [];
  try {
    for (const session of cycle.sessions) {
      const res = await lockEscrow({
        userId: session.receiverId,
        sessionId: session.id,
        amount: session.creditAmount,
        description: `قفل امانت زنجیره (${session.skill.titleFa})`,
        idempotencyKey: `lock:${session.id}`,
      });
      if (!res.alreadyApplied) {
        lockedSessions.push({ sessionId: session.id, userId: session.receiverId });
      }
    }
  } catch (err) {
    // Atomic rollback of any legs locked in this batch
    for (const item of lockedSessions) {
      await refundEscrow({
        sessionId: item.sessionId,
        userId: item.userId,
        reason: "برگشت خودکار به‌دلیل ناموفق بودن قفل یکی از یال‌ها",
      });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "قفل امانت ناموفق بود." },
      { status: 400 }
    );
  }

  await prisma.exchangeCycle.update({
    where: { id },
    data: { status: "LOCKED_ESCROW" },
  });

  const nameMap = new Map(cycle.participants.map((p) => [p.userId, p.user.name.split(" ")[0]]));
  const titleNames = ordered.map((uid) => nameMap.get(uid) ?? "عضو").join(" → ");

  const room = await prisma.chatRoom.upsert({
    where: { cycleId: id },
    update: {},
    create: { cycleId: id, title: `زنجیره ${titleNames}` },
  });

  await prisma.chatMessage.create({
    data: {
      roomId: room.id,
      type: "SYSTEM",
      content: "همه اعضا تایید کردند. اعتبار هر یال در امانت قفل شد.",
      metadataJson: JSON.stringify({ event: "ESCROW_LOCKED" }),
    },
  });

  return NextResponse.json({ status: "LOCKED_ESCROW", locked: true, roomId: room.id });
}

function orderParticipants(
  ids: string[],
  sessions: { providerId: string; receiverId: string }[]
) {
  if (sessions.length === 0) return ids;
  const start = sessions[0].providerId;
  const ordered = [start];
  let cursor = start;
  for (let i = 0; i < ids.length; i++) {
    const next = sessions.find((s) => s.providerId === cursor);
    if (!next || ordered.includes(next.receiverId)) break;
    ordered.push(next.receiverId);
    cursor = next.receiverId;
  }
  return ordered.length ? ordered : ids;
}

