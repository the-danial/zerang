import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const users = await prisma.user.count();
    return NextResponse.json({
      ok: true,
      app: "zerang",
      database: "connected",
      users,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        app: "zerang",
        database: "unavailable",
        error: error instanceof Error ? error.message : "Database error",
      },
      { status: 503 },
    );
  }
}
