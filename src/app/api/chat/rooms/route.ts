import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });

  const rooms = await prisma.chatRoom.findMany({
    where: {
      OR: [
        { cycle: { participants: { some: { userId: user.id } } } },
        { session: { OR: [{ providerId: user.id }, { receiverId: user.id }] } },
      ],
    },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      cycle: { include: { participants: { include: { user: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    rooms: rooms.map((r) => ({
      id: r.id,
      title: r.title,
      last: r.messages[0] ?? null,
      members: r.cycle?.participants.map((p) => p.user.name) ?? [],
    })),
  });
}
