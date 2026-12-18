import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { markReviewUniqueness, recomputeTrust } from "@/lib/services/anti-abuse.service";
import { onReview } from "@/lib/services/gamification.service";

const schema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(400).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;

  const body = schema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: "امتیاز باید بین ۱ تا ۵ باشد." }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });
  if (session.receiverId !== user.id) {
    return NextResponse.json({ error: "فقط گیرنده مهارت می‌تواند بازخورد ثبت کند." }, { status: 403 });
  }
  if (session.status !== "COMPLETED") {
    return NextResponse.json({ error: "بازخورد بعد از تکمیل جلسه ثبت می‌شود." }, { status: 400 });
  }

  const existing = await prisma.review.findFirst({
    where: { sessionId: id, reviewerId: user.id },
  });
  if (existing) {
    return NextResponse.json({ error: "بازخورد این جلسه قبلاً ثبت شده است." }, { status: 409 });
  }

  const { isUniquePeerCounted } = await markReviewUniqueness({
    reviewerId: user.id,
    revieweeId: session.providerId,
  });

  const review = await prisma.review.create({
    data: {
      sessionId: id,
      reviewerId: user.id,
      revieweeId: session.providerId,
      rating: body.data.rating,
      comment: body.data.comment?.trim() || null,
      isUniquePeerCounted,
    },
  });

  const trust = await recomputeTrust(session.providerId);
  const xp = await onReview(user.id);

  return NextResponse.json({ review, trust, xp });
}
