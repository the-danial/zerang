import { prisma } from "../prisma";

/**
 * Trust is derived only from reviews whose peer pair has not already
 * been counted. Repeat exchanges with the same friend do not raise trust.
 */
export async function recomputeTrust(userId: string) {
  const reviews = await prisma.review.findMany({
    where: { revieweeId: userId, isUniquePeerCounted: true },
    orderBy: { createdAt: "asc" },
  });

  const seenPeers = new Set<string>();
  const uniqueRatings: number[] = [];
  for (const r of reviews) {
    if (seenPeers.has(r.reviewerId)) continue;
    seenPeers.add(r.reviewerId);
    uniqueRatings.push(r.rating);
  }

  const trustScore =
    uniqueRatings.length === 0
      ? 4.5
      : Math.round(
          (uniqueRatings.reduce((a, b) => a + b, 0) / uniqueRatings.length) * 100
        ) / 100;

  await prisma.user.update({
    where: { id: userId },
    data: { trustScore },
  });

  if (trustScore >= 4.8 && uniqueRatings.length >= 3) {
    await prisma.userBadge.upsert({
      where: { userId_badgeCode: { userId, badgeCode: "FIVE_STAR" } },
      update: {},
      create: { userId, badgeCode: "FIVE_STAR" },
    });
  }

  return { trustScore, uniquePeers: uniqueRatings.length };
}

export async function markReviewUniqueness(params: {
  reviewerId: string;
  revieweeId: string;
}) {
  const prior = await prisma.review.findFirst({
    where: {
      reviewerId: params.reviewerId,
      revieweeId: params.revieweeId,
      isUniquePeerCounted: true,
    },
  });
  return { isUniquePeerCounted: !prior };
}

export async function leaderboard() {
  const users = await prisma.user.findMany({
    include: {
      receivedReviews: { where: { isUniquePeerCounted: true } },
      providedSessions: { where: { status: "COMPLETED" } },
    },
  });

  const rows = users
    .map((u) => {
      const peers = new Set(u.receivedReviews.map((r) => r.reviewerId));
      const hours = u.providedSessions.reduce((s, sess) => s + sess.durationUnits, 0);
      return {
        id: u.id,
        name: u.name,
        major: u.major,
        avatarColor: u.avatarColor,
        level: u.level,
        trustScore: u.trustScore,
        uniquePeers: peers.size,
        taughtHours: Math.round(hours * 100) / 100,
        score: peers.size * 10 + hours,
      };
    })
    .sort((a, b) => b.score - a.score);

  return rows;
}
