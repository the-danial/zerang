import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function canAccess(roomId: string, userId: string) {
  const room = await prisma.chatRoom.findUnique({
    where: { id: roomId },
    include: {
      cycle: {
        include: {
          participants: true,
          sessions: {
            include: { skill: true, provider: { select: { name: true } }, receiver: { select: { name: true } } },
          },
        },
      },
      session: {
        include: { skill: true, provider: { select: { name: true } }, receiver: { select: { name: true } } },
      },
    },
  });
  if (!room) return null;
  if (room.cycle?.participants.some((p) => p.userId === userId)) return room;
  if (room.session && (room.session.providerId === userId || room.session.receiverId === userId)) {
    return room;
  }
  return null;
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ roomId: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { roomId } = await ctx.params;
  const room = await canAccess(roomId, user.id);
  if (!room) return NextResponse.json({ error: "اتاق پیدا نشد." }, { status: 404 });

  const messages = await prisma.chatMessage.findMany({
    where: { roomId },
    include: { sender: { select: { id: true, name: true, avatarColor: true } } },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  const sessions = room.cycle?.sessions ?? (room.session ? [room.session] : []);
  const mySession = sessions.find(
    (s) => s.providerId === user.id || s.receiverId === user.id
  );

  return NextResponse.json({
    room: {
      id: room.id,
      title: room.title,
      cycleId: room.cycleId,
      mySessionId: mySession?.id ?? null,
    },
    messages,
  });
}

const schema = z.object({
  type: z.enum(["TEXT", "TIME_PROPOSAL", "SPOT_SUGGESTION"]).default("TEXT"),
  content: z.string().min(1).max(1000),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ roomId: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { roomId } = await ctx.params;
  const room = await canAccess(roomId, user.id);
  if (!room) return NextResponse.json({ error: "اتاق پیدا نشد." }, { status: 404 });
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "پیام نامعتبر است." }, { status: 400 });

  const message = await prisma.chatMessage.create({
    data: {
      roomId,
      senderId: user.id,
      type: body.data.type,
      content: body.data.content,
      metadataJson: body.data.metadata ? JSON.stringify(body.data.metadata) : null,
    },
    include: { sender: { select: { id: true, name: true, avatarColor: true } } },
  });
  return NextResponse.json({ message });
}

const patchSchema = z.object({
  messageId: z.string().min(1),
  action: z.enum(["ACCEPT_TIME"]),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ roomId: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { roomId } = await ctx.params;
  const room = await canAccess(roomId, user.id);
  if (!room) return NextResponse.json({ error: "اتاق پیدا نشد." }, { status: 404 });

  const body = patchSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });

  const msg = await prisma.chatMessage.findFirst({
    where: { id: body.data.messageId, roomId, type: "TIME_PROPOSAL" },
  });
  if (!msg) return NextResponse.json({ error: "پیشنهاد زمان پیدا نشد." }, { status: 404 });

  let meta: Record<string, unknown> = {};
  try {
    meta = msg.metadataJson ? (JSON.parse(msg.metadataJson) as Record<string, unknown>) : {};
  } catch {
    meta = {};
  }

  if (meta.status === "accepted") {
    return NextResponse.json({ ok: true, already: true });
  }

  meta.status = "accepted";
  meta.acceptedBy = user.name;

  await prisma.chatMessage.update({
    where: { id: msg.id },
    data: { metadataJson: JSON.stringify(meta) },
  });

  await prisma.chatMessage.create({
    data: {
      roomId,
      type: "SYSTEM",
      content: `زمان «${msg.content}» توسط ${user.name} تایید شد.`,
      metadataJson: JSON.stringify({ event: "TIME_ACCEPTED", messageId: msg.id }),
    },
  });

  return NextResponse.json({ ok: true });
}
