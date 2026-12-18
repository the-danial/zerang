import { prisma } from "../prisma";
import { levelFromXp } from "../utils";

const XP = {
  PROFILE: 50,
  TEACH: 120,
  LEARN: 60,
  CYCLE_BONUS: 150,
  REVIEW: 30,
} as const;

export async function grantXp(userId: string, amount: number, reason: string) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: { xp: { increment: amount } },
  });
  const { current } = levelFromXp(user.xp);
  let leveledUp = false;
  if (current.level !== user.level) {
    await prisma.user.update({
      where: { id: userId },
      data: { level: current.level },
    });
    leveledUp = true;
  }
  return { xp: user.xp, level: current.level, leveledUp, reason };
}

export async function unlockBadge(userId: string, badgeCode: string) {
  const existing = await prisma.userBadge.findUnique({
    where: { userId_badgeCode: { userId, badgeCode } },
  });
  if (existing) return { unlocked: false as const, badgeCode };
  await prisma.userBadge.create({ data: { userId, badgeCode } });
  return { unlocked: true as const, badgeCode };
}

export async function onSessionCompleted(params: {
  providerId: string;
  receiverId: string;
  cycleId: string | null;
}) {
  const providerXp = await grantXp(params.providerId, XP.TEACH, "تدریس");
  const learnerXp = await grantXp(params.receiverId, XP.LEARN, "یادگیری");

  const newBadges: string[] = [];
  const teachCount = await prisma.session.count({
    where: { providerId: params.providerId, status: "COMPLETED" },
  });
  if (teachCount >= 1) {
    const b = await unlockBadge(params.providerId, "FIRST_TEACH");
    if (b.unlocked) newBadges.push(b.badgeCode);
  }

  const checkins = await prisma.session.count({
    where: {
      providerId: params.providerId,
      status: "COMPLETED",
    },
  });
  if (checkins >= 5) {
    const b = await unlockBadge(params.providerId, "PUNCTUAL");
    if (b.unlocked) newBadges.push(b.badgeCode);
  }

  let cycleBonus = false;
  if (params.cycleId) {
    const remaining = await prisma.session.count({
      where: {
        cycleId: params.cycleId,
        status: { notIn: ["COMPLETED", "CANCELLED"] },
      },
    });
    if (remaining === 0) {
      await prisma.exchangeCycle.update({
        where: { id: params.cycleId },
        data: { status: "COMPLETED" },
      });
      const members = await prisma.cycleParticipant.findMany({
        where: { cycleId: params.cycleId },
      });
      if (members.length >= 3) {
        for (const m of members) {
          await grantXp(m.userId, XP.CYCLE_BONUS, "پاداش زنجیره");
          const done = await prisma.exchangeCycle.count({
            where: {
              status: "COMPLETED",
              participants: { some: { userId: m.userId } },
            },
          });
          const first = await unlockBadge(m.userId, "FIRST_LOOP");
          if (first.unlocked && m.userId === params.providerId) newBadges.push(first.badgeCode);
          if (done >= 3) await unlockBadge(m.userId, "CYCLE_PRO");
        }
        cycleBonus = true;
      }
    }
  }

  return { providerXp, learnerXp, newBadges, cycleBonus };
}

export async function onReview(reviewerId: string) {
  return grantXp(reviewerId, XP.REVIEW, "بازخورد");
}

export { XP };
