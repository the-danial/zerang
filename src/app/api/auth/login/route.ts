import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSession, verifyPassword } from "@/lib/auth";

const schema = z.object({
  studentId: z.string().regex(/^\d{8,10}$/),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  const body = schema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: "شماره دانشجویی یا رمز نادرست است." }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { studentId: body.data.studentId },
  });
  if (!user || !(await verifyPassword(body.data.password, user.passwordHash))) {
    return NextResponse.json({ error: "شماره دانشجویی یا رمز نادرست است." }, { status: 401 });
  }
  await setSessionCookie(await signSession(user.id));
  return NextResponse.json({ id: user.id, name: user.name });
}
