import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSession } from "@/lib/auth";

const DEMO_IDS = ["40110001", "40110002", "40110003", "40110004", "40110005", "40110006"];

const schema = z.object({
  studentId: z.string(),
});

export async function POST(req: Request) {
  const body = schema.safeParse(await req.json());
  if (!body.success || !DEMO_IDS.includes(body.data.studentId)) {
    return NextResponse.json({ error: "شخصیت دمو نامعتبر است." }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { studentId: body.data.studentId },
  });
  if (!user) {
    return NextResponse.json({ error: "کاربر دمو پیدا نشد. سید را اجرا کنید." }, { status: 404 });
  }
  await setSessionCookie(await signSession(user.id));
  return NextResponse.json({ id: user.id, name: user.name, studentId: user.studentId });
}
