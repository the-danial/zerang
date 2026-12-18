import { prisma } from "../prisma";
import { tierMultiplier } from "../utils";

type SlotMap = Record<string, string[]>;

export type CycleNode = {
  id: string;
  name: string;
  major: string;
  avatarColor: string;
  level: number;
  trustScore: number;
};

export type CycleEdge = {
  id: string;
  source: string;
  target: string;
  skillId: string;
  skillTitle: string;
  tier: number;
  score: number;
  mode: string;
};

export type DiscoveredCycle = {
  userIds: string[];
  score: number;
  edges: CycleEdge[];
  nodes: CycleNode[];
};

type Offer = {
  userId: string;
  skillId: string;
  tier: number;
  mode: string;
};

function overlapScore(a: SlotMap, b: SlotMap) {
  const days = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"];
  let shared = 0;
  let possible = 0;
  for (const d of days) {
    const as = new Set(a[d] ?? []);
    const bs = b[d] ?? [];
    if (as.size === 0 && bs.length === 0) continue;
    possible += 1;
    if (bs.some((slot) => as.has(slot))) shared += 1;
  }
  if (possible === 0) return 0.5;
  return shared / possible;
}

function edgeScore(params: {
  skillMatch: number;
  timeOverlap: number;
  trust: number;
  tierParity: number;
}) {
  return (
    0.45 * params.skillMatch +
    0.25 * params.timeOverlap +
    0.2 * params.trust +
    0.1 * params.tierParity
  );
}

async function loadGraph(extraOffers: Offer[] = []) {
  const users = await prisma.user.findMany({
    include: {
      skills: { where: { isActive: true }, include: { skill: true } },
    },
  });

  const offers = new Map<string, Offer[]>();
  const wants = new Map<string, Set<string>>();
  const availability = new Map<string, SlotMap>();

  for (const u of users) {
    availability.set(u.id, safeJson(u.availabilityJson));
    const o: Offer[] = [];
    const w = new Set<string>();
    for (const s of u.skills) {
      if (s.type === "OFFER") {
        o.push({
          userId: u.id,
          skillId: s.skillId,
          tier: s.skill.baseTier,
          mode: s.mode,
        });
      } else if (s.type === "WANT") {
        w.add(s.skillId);
      }
    }
    offers.set(u.id, o);
    wants.set(u.id, w);
  }

  for (const extra of extraOffers) {
    const list = offers.get(extra.userId) ?? [];
    if (!list.some((o) => o.skillId === extra.skillId)) list.push(extra);
    offers.set(extra.userId, list);
  }

  return { users, offers, wants, availability };
}

function safeJson(raw: string): SlotMap {
  try {
    const parsed = JSON.parse(raw) as SlotMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Weighted bounded DFS. Finds simple directed cycles of length 2..4.
 * An edge u -> v exists when u offers a skill that v wants.
 * Direction: teacher -> learner.
 */
export async function discoverCycles(options?: {
  forUserId?: string;
  extraOffers?: Offer[];
  limit?: number;
}): Promise<DiscoveredCycle[]> {
  const { users, offers, wants, availability } = await loadGraph(options?.extraOffers ?? []);
  const userById = new Map(users.map((u) => [u.id, u]));
  const skills = await prisma.canonicalSkill.findMany();
  const skillById = new Map(skills.map((s) => [s.id, s]));

  const adjacency = new Map<
    string,
    { to: string; skillId: string; tier: number; mode: string; score: number }[]
  >();

  for (const [teacherId, teacherOffers] of offers) {
    const teacher = userById.get(teacherId);
    if (!teacher) continue;
    for (const [learnerId, learnerWants] of wants) {
      if (teacherId === learnerId) continue;
      const learner = userById.get(learnerId);
      if (!learner) continue;
      const learnerOffers = offers.get(learnerId) ?? [];
      const learnerBestTier =
        learnerOffers.length > 0
          ? Math.max(...learnerOffers.map((lo) => lo.tier))
          : 1;

      let best: { skillId: string; tier: number; mode: string; score: number } | null = null;
      for (const offer of teacherOffers) {
        if (!learnerWants.has(offer.skillId)) continue;
        const trust = Math.min(Math.max(teacher.trustScore, 0), 5) / 5;
        const time = overlapScore(
          availability.get(teacherId) ?? {},
          availability.get(learnerId) ?? {}
        );
        const tierDiff = Math.abs(offer.tier - learnerBestTier);
        const tierParity = Math.max(0.3, 1 - tierDiff * 0.35);
        const score = edgeScore({
          skillMatch: 1,
          timeOverlap: time,
          trust,
          tierParity,
        });
        if (!best || score > best.score) {
          best = { skillId: offer.skillId, tier: offer.tier, mode: offer.mode, score };
        }
      }
      if (!best) continue;
      const list = adjacency.get(teacherId) ?? [];
      list.push({ to: learnerId, ...best });
      adjacency.set(teacherId, list);
    }
  }

  const cycles: DiscoveredCycle[] = [];
  const seen = new Set<string>();

  function record(
    path: string[],
    closingSkill: { skillId: string; tier: number; mode: string; score: number }
  ) {
    const ids = [...path];
    const key = rotateKey(ids);
    if (seen.has(key)) return;
    seen.add(key);

    const edges: CycleEdge[] = [];
    let total = 0;
    for (let i = 0; i < ids.length; i++) {
      const from = ids[i];
      const to = ids[(i + 1) % ids.length];
      const link =
        i === ids.length - 1
          ? closingSkill
          : adjacency.get(from)?.find((e) => e.to === to);
      if (!link) return;
      const skill = skillById.get(link.skillId);
      edges.push({
        id: `${from}->${to}`,
        source: from,
        target: to,
        skillId: link.skillId,
        skillTitle: skill?.titleFa ?? "مهارت",
        tier: link.tier,
        mode: link.mode,
        score: Math.round(link.score * 1000) / 1000,
      });
      total += link.score;
    }

    const nodes: CycleNode[] = ids.map((id) => {
      const u = userById.get(id)!;
      return {
        id: u.id,
        name: u.name,
        major: u.major,
        avatarColor: u.avatarColor,
        level: u.level,
        trustScore: u.trustScore,
      };
    });

    cycles.push({
      userIds: ids,
      score: Math.round((total / ids.length) * 1000) / 1000,
      edges,
      nodes,
    });
  }

  const starts = options?.forUserId ? [options.forUserId] : [...userById.keys()];

  for (const start of starts) {
    const stack: { node: string; path: string[] }[] = [{ node: start, path: [start] }];
    while (stack.length) {
      const { node, path } = stack.pop()!;
      const nexts = adjacency.get(node) ?? [];
      for (const edge of nexts) {
        if (edge.to === start && path.length >= 2 && path.length <= 4) {
          record(path, edge);
          continue;
        }
        if (path.includes(edge.to)) continue;
        if (path.length >= 4) continue;
        stack.push({ node: edge.to, path: [...path, edge.to] });
      }
    }
  }

  cycles.sort((a, b) => b.score - a.score);
  const limit = options?.limit ?? 12;
  return cycles.slice(0, limit);
}

/**
 * Canonical key for a directed cycle (rotations only, preserving direction).
 */
function rotateKey(ids: string[]) {
  const n = ids.length;
  let best = ids.join(">");
  for (let i = 1; i < n; i++) {
    const rot = [...ids.slice(i), ...ids.slice(0, i)].join(">");
    if (rot < best) best = rot;
  }
  return best;
}

export async function simulateWhatIf(userId: string, skillId: string) {
  const skill = await prisma.canonicalSkill.findUnique({ where: { id: skillId } });
  if (!skill) throw new Error("مهارت پیدا نشد");

  const before = await discoverCycles({ forUserId: userId, limit: 20 });
  const after = await discoverCycles({
    forUserId: userId,
    extraOffers: [{ userId, skillId, tier: skill.baseTier, mode: "BOTH" }],
    limit: 20,
  });

  const beforeKeys = new Set(before.map((c) => rotateKey(c.userIds)));
  const fresh = after.filter((c) => !beforeKeys.has(rotateKey(c.userIds)));

  return {
    skill: {
      id: skill.id,
      titleFa: skill.titleFa,
      tier: skill.baseTier,
      multiplier: tierMultiplier(skill.baseTier),
    },
    existingCount: before.length,
    newCycles: fresh,
  };
}

export async function chainsTouchingSkill(userId: string, skillId: string) {
  const cycles = await discoverCycles({ forUserId: userId, limit: 30 });
  return cycles.some((c) =>
    c.edges.some(
      (e) => e.skillId === skillId && (e.source === userId || e.target === userId)
    )
  );
}
