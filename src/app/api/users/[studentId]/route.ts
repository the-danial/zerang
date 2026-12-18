import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ studentId: string }> }
) {
  const { studentId } = await ctx.params;
  const user = await prisma.user.findUnique({
    where: { studentId },
    select: {
      id: true,
      studentId: true,
      name: true,
      major: true,
      entryYear: true,
      bio: true,
      avatarColor: true,
      trustScore: true,
      xp: true,
      level: true,
      streakWeeks: true,
      badges: { select: { badgeCode: true, unlockedAt: true } },
      skills: {
        where: { isActive: true },
        include: { skill: true },
      },
      courses: {
        where: { isActive: true },
        include: { skill: true },
      },
    },
  });

  if (!user) return NextResponse.json({ error: "دانشجو پیدا نشد." }, { status: 404 });

  const [completedTaught, reviews] = await Promise.all([
    prisma.session.findMany({
      where: { providerId: user.id, status: "COMPLETED" },
      select: { durationUnits: true },
    }),
    prisma.review.findMany({
      where: { revieweeId: user.id },
      include: { reviewer: { select: { name: true, major: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const taughtHours =
    Math.round(completedTaught.reduce((acc, s) => acc + s.durationUnits, 0) * 100) / 100;

  return NextResponse.json({
    passport: {
      ...user,
      taughtHours,
      completedSessionsCount: completedTaught.length,
      reviews,
    },
  });
}
