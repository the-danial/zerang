import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      skill: true,
      provider: { select: { id: true, name: true, major: true, avatarColor: true, trustScore: true } },
      receiver: { select: { id: true, name: true, major: true, avatarColor: true, trustScore: true } },
      miniCourse: true,
      chatRoom: true,
      reviews: { where: { reviewerId: user.id } },
    },
  });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });
  if (session.providerId !== user.id && session.receiverId !== user.id) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  return NextResponse.json({
    session: {
      ...session,
      isProvider: session.providerId === user.id,
      revealOtp: session.receiverId === user.id || session.status !== "SCHEDULED",
      hasReviewed: session.reviews.length > 0,
    },
  });
}

const agendaItemSchema = z.union([
  z.string(),
  z.object({ text: z.string(), done: z.boolean() }),
]);

const patchSchema = z.object({
  agenda: z.array(agendaItemSchema).optional(),
  sharedNotes: z.string().max(4000).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  locationOrLink: z.string().max(300).optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "وارد نشده‌اید." }, { status: 401 });
  const { id } = await ctx.params;
  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "جلسه پیدا نشد." }, { status: 404 });
  if (session.providerId !== user.id && session.receiverId !== user.id) {
    return NextResponse.json({ error: "دسترسی ندارید." }, { status: 403 });
  }
  const body = patchSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "داده نامعتبر است." }, { status: 400 });

  const updated = await prisma.session.update({
    where: { id },
    data: {
      ...(body.data.agenda ? { agendaJson: JSON.stringify(body.data.agenda) } : {}),
      ...(body.data.sharedNotes !== undefined ? { sharedNotes: body.data.sharedNotes } : {}),
      ...(body.data.scheduledAt !== undefined
        ? { scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : null }
        : {}),
      ...(body.data.locationOrLink !== undefined
        ? { locationOrLink: body.data.locationOrLink }
        : {}),
    },
  });
  return NextResponse.json({ session: updated });
}
