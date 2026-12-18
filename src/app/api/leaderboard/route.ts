import { NextResponse } from "next/server";
import { leaderboard } from "@/lib/services/anti-abuse.service";

export async function GET() {
  const rows = await leaderboard();
  return NextResponse.json({ rows });
}
