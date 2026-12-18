import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });

  const cycles = await prisma.exchangeCycle.findMany({
    where: { participants: { some: { userId: user.id } } },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              major: true,
              avatarColor: true,
              level: true,
              trustScore: true,
            },
          },
        },
      },
      sessions: {
        include: {
          skill: true,
          provider: { select: { id: true, name: true, avatarColor: true } },
          receiver: { select: { id: true, name: true, avatarColor: true } },
        },
      },
      chatRoom: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ cycles });
}
