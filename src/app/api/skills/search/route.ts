import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { discoverCycles } from "@/lib/services/matching.service";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const category = url.searchParams.get("category") ?? "";
  const tier = url.searchParams.get("tier");
  const mode = url.searchParams.get("mode") ?? "";
  const duration = url.searchParams.get("duration");
  const minTrust = Number(url.searchParams.get("minTrust") ?? "0");
  const chainsOnly = url.searchParams.get("chains") === "1";

  const offers = await prisma.userSkill.findMany({
    where: {
      type: "OFFER",
      isActive: true,
      ...(mode && mode !== "BOTH" ? { mode: { in: [mode, "BOTH"] } } : {}),
      user: minTrust > 0 ? { trustScore: { gte: minTrust } } : undefined,
      skill: {
        ...(category ? { category } : {}),
        ...(tier ? { baseTier: Number(tier) } : {}),
      },
    },
    include: {
      skill: true,
      user: {
        select: {
          id: true,
          studentId: true,
          name: true,
          major: true,
          avatarColor: true,
          trustScore: true,
          level: true,
          createdAt: true,
        },
      },
    },
  });

  const courses = await prisma.miniCourse.findMany({
    where: { isActive: true },
  });

  let filtered = offers.filter((o) => {
    if (!q) return true;
    const aliases = safeAliases(o.skill.aliasesJson);
    const blob = [o.skill.titleFa, o.skill.slug, o.skill.category, o.user.name, ...aliases]
      .join(" ")
      .toLowerCase();
    const related = courses.filter(
      (c) => c.userId === o.userId && c.skillId === o.skillId
    );
    const syllabus = related
      .map((c) => `${c.title} ${c.description ?? ""} ${safeAliases(c.syllabusJson).join(" ")}`)
      .join(" ");
    return blob.includes(q) || syllabus.toLowerCase().includes(q);
  });

  if (duration) {
    const units = Number(duration);
    const matching = new Set(
      courses.filter((c) => c.durationUnits === units).map((c) => `${c.userId}:${c.skillId}`)
    );
    filtered = filtered.filter((o) => matching.has(`${o.userId}:${o.skillId}`));
  }

  const me = await getSessionUserId();
  const chainOfferPairs = new Set<string>();
  const myWantIds = new Set<string>();

  if (me) {
    const [cycles, myWants] = await Promise.all([
      discoverCycles({ forUserId: me, limit: 40 }),
      prisma.userSkill.findMany({ where: { userId: me, type: "WANT", isActive: true } }),
    ]);
    for (const w of myWants) myWantIds.add(w.skillId);
    for (const c of cycles) {
      for (const e of c.edges) {
        if (e.target === me) {
          chainOfferPairs.add(`${e.source}:${e.skillId}`);
        }
      }
    }
    if (chainsOnly) {
      filtered = filtered.filter(
        (o) => chainOfferPairs.has(`${o.userId}:${o.skillId}`) && o.userId !== me
      );
    }
  }

  const result = filtered.map((o) => {
    const inChainWithMe = me !== null && chainOfferPairs.has(`${o.userId}:${o.skillId}`);
    const matchesMyWant = myWantIds.has(o.skillId);
    const matchScore =
      (inChainWithMe ? 50 : 0) + (matchesMyWant ? 25 : 0) + o.user.trustScore * 4;

    return {
      id: o.id,
      mode: o.mode,
      proficiency: o.proficiency,
      isMine: me === o.userId,
      inChainWithMe,
      matchScore,
      createdAt: o.user.createdAt,
      skill: {
        id: o.skill.id,
        titleFa: o.skill.titleFa,
        category: o.skill.category,
        baseTier: o.skill.baseTier,
        iconName: o.skill.iconName,
        aliases: safeAliases(o.skill.aliasesJson),
      },
      teacher: o.user,
      courses: courses
        .filter((c) => c.userId === o.userId && c.skillId === o.skillId)
        .map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          durationUnits: c.durationUnits,
          syllabus: safeAliases(c.syllabusJson),
        })),
    };
  });

  const sort = url.searchParams.get("sort") ?? "match";
  result.sort((a, b) => {
    if (sort === "trust") return b.teacher.trustScore - a.teacher.trustScore;
    if (sort === "cost") return a.skill.baseTier - b.skill.baseTier;
    if (sort === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return b.matchScore - a.matchScore;
  });

  return NextResponse.json({ items: result });
}

function safeAliases(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
