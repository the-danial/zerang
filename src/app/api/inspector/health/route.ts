import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { discoverCycles } from "@/lib/services/matching.service";

export async function GET() {
  const [totalUsers, totalSkills, cycles, sessions, ledgerSum] = await Promise.all([
    prisma.user.count(),
    prisma.canonicalSkill.count(),
    prisma.exchangeCycle.findMany({ select: { id: true, status: true, matchScore: true } }),
    prisma.session.findMany({ select: { id: true, status: true, creditAmount: true } }),
    prisma.ledgerEntry.aggregate({
      where: { bucket: "ESCROW" },
      _sum: { delta: true },
    }),
  ]);

  const potentialCycles = await discoverCycles({ limit: 20 });

  return NextResponse.json({
    totalUsers,
    totalSkills,
    potentialCyclesCount: potentialCycles.length,
    cyclesByStatus: {
      active: cycles.filter((c) => ["LOCKED_ESCROW", "IN_PROGRESS"].includes(c.status)).length,
      proposed: cycles.filter((c) => c.status === "PROPOSED").length,
      completed: cycles.filter((c) => c.status === "COMPLETED").length,
      degraded: cycles.filter((c) => c.status === "DEGRADED").length,
    },
    sessionsByStatus: {
      scheduled: sessions.filter((s) => s.status === "SCHEDULED").length,
      checkedIn: sessions.filter((s) => s.status === "CHECKED_IN").length,
      completed: sessions.filter((s) => s.status === "COMPLETED").length,
      cancelled: sessions.filter((s) => s.status === "CANCELLED").length,
    },
    totalEscrowLocked: Math.round((ledgerSum._sum.delta ?? 0) * 100) / 100,
  });
}
