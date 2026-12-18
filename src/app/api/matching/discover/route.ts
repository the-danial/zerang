import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { discoverCycles } from "@/lib/services/matching.service";

export async function POST() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const cycles = await discoverCycles({ forUserId: user.id, limit: 8 });
  return NextResponse.json({ cycles });
}
