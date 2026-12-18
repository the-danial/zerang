import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tierMultiplier } from "@/lib/utils";

const schema = z.object({
  userIds: z.array(z.string()).min(2).max(4),
  edges: z.array(
    z.object({
      source: z.string(),
      target: z.string(),
      skillId: z.string(),
      tier: z.number(),
    })
  ),
  matchScore: z.number(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "داده زنجیره نامعتبر است." }, { status: 400 });
  if (!body.data.userIds.includes(user.id)) {
    return NextResponse.json({ error: "باید عضو زنجیره باشید." }, { status: 403 });
  }

  const cycle = await prisma.exchangeCycle.create({
    data: {
      status: "PROPOSED",
      matchScore: body.data.matchScore,
      expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      participants: {
        create: body.data.userIds.map((userId) => ({
          userId,
          accepted: userId === user.id,
          acceptedAt: userId === user.id ? new Date() : null,
        })),
      },
    },
  });

  for (const edge of body.data.edges) {
    const units = 1;
    const credit = Math.round(tierMultiplier(edge.tier) * units * 100) / 100;
    const otp = String(randomInt(100000, 1000000));
    await prisma.session.create({
      data: {
        cycleId: cycle.id,
        providerId: edge.source,
        receiverId: edge.target,
        skillId: edge.skillId,
        durationUnits: units,
        tierMultiplier: tierMultiplier(edge.tier),
        creditAmount: credit,
        startOtp: otp,
        status: "SCHEDULED",
        agendaJson: JSON.stringify(["آشنایی", "تمرین اصلی", "جمع‌بندی"]),
      },
    });
  }

  return NextResponse.json({ id: cycle.id });
}
