import { getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LandingView } from "@/components/landing/landing-view";

export const dynamic = "force-dynamic";

export default async function Home() {
  const userId = await getSessionUserId();

  let stats = { users: 6, skills: 20, courses: 10, cycles: 1 };
  try {
    const [users, skills, courses, cycles] = await Promise.all([
      prisma.user.count(),
      prisma.canonicalSkill.count(),
      prisma.miniCourse.count(),
      prisma.exchangeCycle.count(),
    ]);
    stats = { users, skills, courses, cycles };
  } catch {
    // Fallback stats when DB is not yet migrated/seeded during initial deploy
  }

  return (
    <LandingView
      isLoggedIn={Boolean(userId)}
      stats={stats}
    />
  );
}
