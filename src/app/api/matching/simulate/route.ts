import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { simulateWhatIf } from "@/lib/services/matching.service";

const schema = z.object({ skillId: z.string().min(1) });

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "مهارت نامعتبر است." }, { status: 400 });
  const result = await simulateWhatIf(user.id, body.data.skillId);
  return NextResponse.json(result);
}
