import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const courses = await prisma.miniCourse.findMany({
    where: { userId: user.id },
    include: { skill: true },
    orderBy: { title: "asc" },
  });
  return NextResponse.json({ courses });
}

const schema = z.object({
  id: z.string().optional(),
  skillId: z.string(),
  title: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  durationUnits: z.union([z.literal(0.5), z.literal(1)]),
  syllabus: z.array(z.string().min(1).max(120)).min(3).max(5),
  prerequisites: z.string().max(200).optional(),
  isActive: z.boolean().optional(),
});

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "سرفصل نامعتبر است. ۳ تا ۵ مورد لازم است." }, { status: 400 });

  const offer = await prisma.userSkill.findFirst({
    where: { userId: user.id, skillId: body.data.skillId, type: "OFFER", isActive: true },
  });
  if (!offer) {
    return NextResponse.json({ error: "اول این مهارت را در بخش آموزش فعال کنید." }, { status: 400 });
  }

  const course = await prisma.miniCourse.create({
    data: {
      userId: user.id,
      skillId: body.data.skillId,
      title: body.data.title,
      description: body.data.description,
      durationUnits: body.data.durationUnits,
      syllabusJson: JSON.stringify(body.data.syllabus),
      prerequisites: body.data.prerequisites,
    },
  });
  return NextResponse.json({ course });
}

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = schema.safeParse(await req.json());
  if (!body.success || !body.data.id) {
    return NextResponse.json({ error: "داده نامعتبر است." }, { status: 400 });
  }
  const owned = await prisma.miniCourse.findFirst({
    where: { id: body.data.id, userId: user.id },
  });
  if (!owned) return NextResponse.json({ error: "دوره پیدا نشد." }, { status: 404 });
  const course = await prisma.miniCourse.update({
    where: { id: owned.id },
    data: {
      title: body.data.title,
      description: body.data.description,
      durationUnits: body.data.durationUnits,
      syllabusJson: JSON.stringify(body.data.syllabus),
      prerequisites: body.data.prerequisites,
      isActive: body.data.isActive ?? owned.isActive,
      skillId: body.data.skillId,
    },
  });
  return NextResponse.json({ course });
}

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = (await req.json()) as { id?: string };
  if (!id) return NextResponse.json({ error: "شناسه لازم است." }, { status: 400 });
  await prisma.miniCourse.deleteMany({ where: { id, userId: user.id } });
  return NextResponse.json({ ok: true });
}
