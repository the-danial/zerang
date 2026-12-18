import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, signSession } from "@/lib/auth";

const schema = z.object({
  studentId: z.string().regex(/^\d{8,10}$/),
  password: z.string().min(6).max(72),
  name: z.string().min(2).max(80),
  major: z.string().min(2).max(80),
  entryYear: z.number().int().min(1390).max(1410),
});

export async function POST(req: Request) {
  const body = schema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: "اطلاعات ورود نامعتبر است." }, { status: 400 });
  }
  const exists = await prisma.user.findUnique({
    where: { studentId: body.data.studentId },
  });
  if (exists) {
    return NextResponse.json({ error: "این شماره دانشجویی قبلاً ثبت شده." }, { status: 409 });
  }
  const user = await prisma.user.create({
    data: {
      studentId: body.data.studentId,
      passwordHash: await hashPassword(body.data.password),
      name: body.data.name,
      major: body.data.major,
      entryYear: body.data.entryYear,
      xp: 50,
      level: 1,
    },
  });
  await setSessionCookie(await signSession(user.id));
  return NextResponse.json({ id: user.id, name: user.name });
}
