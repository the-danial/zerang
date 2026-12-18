import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lockEscrow } from "@/lib/services/ledger.service";
import { tierMultiplier } from "@/lib/utils";

const schema = z.object({
  providerId: z.string(),
  skillId: z.string(),
  miniCourseId: z.string().optional(),
  durationUnits: z.union([z.literal(0.5), z.literal(1)]),
  mode: z.enum(["ONLINE", "CAMPUS", "BOTH"]).default("BOTH"),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "درخواست جلسه نامعتبر است." }, { status: 400 });
  if (body.data.providerId === user.id) {
    return NextResponse.json({ error: "نمی‌توانید از خودتان جلسه بگیرید." }, { status: 400 });
  }

  const skill = await prisma.canonicalSkill.findUnique({ where: { id: body.data.skillId } });
  if (!skill) return NextResponse.json({ error: "مهارت پیدا نشد." }, { status: 404 });

  const credit = Math.round(tierMultiplier(skill.baseTier) * body.data.durationUnits * 100) / 100;
  const otp = String(randomInt(100000, 1000000));

  const session = await prisma.session.create({
    data: {
      providerId: body.data.providerId,
      receiverId: user.id,
      skillId: skill.id,
      miniCourseId: body.data.miniCourseId,
      durationUnits: body.data.durationUnits,
      tierMultiplier: tierMultiplier(skill.baseTier),
      creditAmount: credit,
      mode: body.data.mode,
      startOtp: otp,
      status: "SCHEDULED",
      agendaJson: JSON.stringify(["شروع", "تمرین", "جمع‌بندی"]),
    },
  });

  try {
    await lockEscrow({
      userId: user.id,
      sessionId: session.id,
      amount: credit,
      description: `قفل اعتبار برای یادگیری ${skill.titleFa}`,
      idempotencyKey: `lock:${session.id}`,
    });
  } catch (err) {
    await prisma.session.delete({ where: { id: session.id } });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "اعتبار کافی نیست." },
      { status: 400 }
    );
  }

  const room = await prisma.chatRoom.create({
    data: {
      sessionId: session.id,
      title: `جلسه ${skill.titleFa}`,
    },
  });

  return NextResponse.json({ id: session.id, roomId: room.id, credit, otp });
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const sessions = await prisma.session.findMany({
    where: { OR: [{ providerId: user.id }, { receiverId: user.id }] },
    include: { skill: true, provider: true, receiver: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    sessions: sessions.map((s) => ({
      ...s,
      startOtp: s.providerId === user.id || s.receiverId === user.id ? s.startOtp : null,
    })),
  });
}
