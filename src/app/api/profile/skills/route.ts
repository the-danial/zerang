import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const [skills, catalog, completedCount] = await Promise.all([
    prisma.userSkill.findMany({
      where: { userId: user.id },
      include: { skill: true },
    }),
    prisma.canonicalSkill.findMany({ orderBy: { titleFa: "asc" } }),
    prisma.session.count({ where: { providerId: user.id, status: "COMPLETED" } }),
  ]);
  return NextResponse.json({
    skills,
    catalog,
    availabilityJson: user.availabilityJson,
    bio: user.bio,
    tier3Unlocked: completedCount >= 3 && user.trustScore >= 4.5,
    completedCount,
  });
}

const createSchema = z.object({
  skillId: z.string(),
  type: z.enum(["OFFER", "WANT"]),
  proficiency: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
  mode: z.enum(["ONLINE", "CAMPUS", "BOTH"]).default("BOTH"),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = createSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "داده نامعتبر است." }, { status: 400 });

  const canonical = await prisma.canonicalSkill.findUnique({ where: { id: body.data.skillId } });
  if (!canonical) return NextResponse.json({ error: "مهارت استاندارد پیدا نشد." }, { status: 404 });

  if (body.data.type === "OFFER" && canonical.baseTier >= 3) {
    const completedCount = await prisma.session.count({
      where: { providerId: user.id, status: "COMPLETED" },
    });
    if (completedCount < 3 || user.trustScore < 4.5) {
      return NextResponse.json(
        {
          error: `فعال‌سازی تدریس مهارت سطح ۳ (پیشرفته) نیازمند حداقل ۳ جلسه موفق (فعلی: ${completedCount}) و امتیاز اعتماد ۴.۵+ است.`,
        },
        { status: 400 }
      );
    }
  }

  const row = await prisma.userSkill.upsert({
    where: {
      userId_skillId_type: {
        userId: user.id,
        skillId: body.data.skillId,
        type: body.data.type,
      },
    },
    update: {
      proficiency: body.data.proficiency,
      mode: body.data.mode,
      isActive: true,
    },
    create: {
      userId: user.id,
      skillId: body.data.skillId,
      type: body.data.type,
      proficiency: body.data.proficiency,
      mode: body.data.mode,
    },
    include: { skill: true },
  });

  let unlockedBadge: string | null = null;
  const offerCount = await prisma.userSkill.count({
    where: { userId: user.id, type: "OFFER", isActive: true },
  });
  if (offerCount >= 2) {
    const existing = await prisma.userBadge.findUnique({
      where: { userId_badgeCode: { userId: user.id, badgeCode: "MULTI_SKILL" } },
    });
    if (!existing) {
      await prisma.userBadge.create({ data: { userId: user.id, badgeCode: "MULTI_SKILL" } });
      unlockedBadge = "MULTI_SKILL";
    }
  }

  return NextResponse.json({ skill: row, unlockedBadge });
}

const patchSchema = z.object({
  id: z.string(),
  isActive: z.boolean().optional(),
  mode: z.enum(["ONLINE", "CAMPUS", "BOTH"]).optional(),
  proficiency: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  bio: z.string().max(400).optional(),
  availabilityJson: z.string().optional(),
});

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = patchSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "داده نامعتبر است." }, { status: 400 });

  if (body.data.bio !== undefined || body.data.availabilityJson !== undefined) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(body.data.bio !== undefined ? { bio: body.data.bio } : {}),
        ...(body.data.availabilityJson !== undefined
          ? { availabilityJson: body.data.availabilityJson }
          : {}),
      },
    });
  }

  if (body.data.id && body.data.id !== "profile") {
    const owned = await prisma.userSkill.findFirst({
      where: { id: body.data.id, userId: user.id },
    });
    if (!owned) return NextResponse.json({ error: "مهارت پیدا نشد." }, { status: 404 });
    await prisma.userSkill.update({
      where: { id: owned.id },
      data: {
        ...(body.data.isActive !== undefined ? { isActive: body.data.isActive } : {}),
        ...(body.data.mode ? { mode: body.data.mode } : {}),
        ...(body.data.proficiency ? { proficiency: body.data.proficiency } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = (await req.json()) as { id?: string };
  if (!id) return NextResponse.json({ error: "شناسه لازم است." }, { status: 400 });
  await prisma.userSkill.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
