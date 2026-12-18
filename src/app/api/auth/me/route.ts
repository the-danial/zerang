import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getBalances } from "@/lib/services/ledger.service";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });

  const [balances, badges, skills, completedSessions] = await Promise.all([
    getBalances(user.id),
    prisma.userBadge.findMany({ where: { userId: user.id } }),
    prisma.userSkill.findMany({
      where: { userId: user.id },
      include: { skill: true },
    }),
    prisma.session.findMany({
      where: { providerId: user.id, status: "COMPLETED" },
      select: { durationUnits: true },
    }),
  ]);

  const taughtHours =
    Math.round(completedSessions.reduce((acc, s) => acc + s.durationUnits, 0) * 100) / 100;

  return NextResponse.json({
    user: {
      id: user.id,
      studentId: user.studentId,
      name: user.name,
      major: user.major,
      entryYear: user.entryYear,
      bio: user.bio,
      avatarColor: user.avatarColor,
      trustScore: user.trustScore,
      xp: user.xp,
      level: user.level,
      streakWeeks: user.streakWeeks,
      creditLimit: user.creditLimit,
      availabilityJson: user.availabilityJson,
      taughtHours,
      completedSessionsCount: completedSessions.length,
    },
    balances,
    badges,
    skills,
  });
}
