"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckSquare,
  Square,
  Copy,
  Clock,
  Star,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  FastForward,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { CelebrationModal, fireConfetti } from "@/components/gamification/celebration";

type AgendaItem = { text: string; done: boolean };

type Payload = {
  session: {
    id: string;
    status: string;
    startOtp: string;
    creditAmount: number;
    durationUnits: number;
    tierMultiplier: number;
    agendaJson: string;
    sharedNotes: string | null;
    locationOrLink: string | null;
    isProvider: boolean;
    revealOtp: boolean;
    hasReviewed: boolean;
    skill: { titleFa: string };
    provider: { id: string; name: string; major: string; avatarColor: string };
    receiver: { id: string; name: string; major: string; avatarColor: string };
    autoSettleAt: string | null;
  };
};

function parseAgenda(raw: string): AgendaItem[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) =>
      typeof item === "string"
        ? { text: item, done: false }
        : { text: String(item.text ?? ""), done: Boolean(item.done) }
    );
  } catch {
    return [];
  }
}

export default function SessionRoom() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { toast } = useToast();

  const q = useQuery<Payload>({
    queryKey: ["session", id],
    queryFn: () => fetch(`/api/sessions/${id}`).then((r) => r.json()),
  });

  const session = q.data?.session;
  const totalSeconds = session ? Math.round(session.durationUnits * 60 * 60) : 3600;

  const [otp, setOtp] = useState("");
  const [notes, setNotes] = useState("");
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [celebration, setCelebration] = useState<{
    open: boolean;
    badges: string[];
    leveledUp: boolean;
    newLevel: number;
  }>({ open: false, badges: [], leveledUp: false, newLevel: 1 });

  useEffect(() => {
    if (!session) return;
    if (!notesLoaded) {
      setNotes(session.sharedNotes ?? "");
      setNotesLoaded(true);
    }
    setAgenda(parseAgenda(session.agendaJson));
    if (left === null) {
      setLeft(Math.round(session.durationUnits * 60 * 60));
    }
  }, [session, notesLoaded, left]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setLeft((prev) => {
        const cur = prev ?? totalSeconds;
        if (cur <= 1) {
          setRunning(false);
          return 0;
        }
        return cur - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, totalSeconds]);

  function maybeCelebrate(xpData?: {
    providerXp?: { leveledUp?: boolean; level?: number };
    learnerXp?: { leveledUp?: boolean; level?: number };
    newBadges?: string[];
  }) {
    if (!xpData) return;
    const badges = xpData.newBadges ?? [];
    const leveledUp = Boolean(
      (session?.isProvider ? xpData.providerXp?.leveledUp : xpData.learnerXp?.leveledUp)
    );
    const newLevel =
      (session?.isProvider ? xpData.providerXp?.level : xpData.learnerXp?.level) ?? 1;
    if (badges.length > 0 || leveledUp) {
      fireConfetti();
      setCelebration({ open: true, badges, leveledUp, newLevel });
    }
  }

  const checkin = useMutation({
    mutationFn: () =>
      fetch(`/api/sessions/${id}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp }),
      }).then(async (r) => ({ ok: r.ok, body: await r.json() })),
    onSuccess: (res) => {
      if (res.ok) {
        toast("چک‌این تایید شد! جلسه رسماً آغاز گردید.", "success");
        qc.invalidateQueries({ queryKey: ["session", id] });
      } else {
        toast(res.body.error ?? "کد نادرست است", "error");
      }
    },
  });

  const complete = useMutation({
    mutationFn: () =>
      fetch(`/api/sessions/${id}/complete`, { method: "POST" }).then(async (r) => ({
        ok: r.ok,
        body: await r.json(),
      })),
    onSuccess: (res) => {
      if (res.ok) {
        toast("جلسه تسویه شد و اعتبار به مدرس واریز گردید!", "success");
        maybeCelebrate(res.body.xp);
        qc.invalidateQueries({ queryKey: ["session", id] });
        qc.invalidateQueries({ queryKey: ["me"] });
        qc.invalidateQueries({ queryKey: ["cycles"] });
        qc.invalidateQueries({ queryKey: ["wallet"] });
      } else {
        toast(res.body.error ?? "خطا در تسویه", "error");
      }
    },
  });

  const auto = useMutation({
    mutationFn: () =>
      fetch(`/api/sessions/${id}/autosettle`, { method: "POST" }).then(async (r) => ({
        ok: r.ok,
        body: await r.json(),
      })),
    onSuccess: (res) => {
      if (res.ok) {
        toast("۷۲ ساعت شبیه‌سازی شد و اعتبار آزاد گشت!", "success");
        maybeCelebrate(res.body.xp);
        qc.invalidateQueries({ queryKey: ["session", id] });
        qc.invalidateQueries({ queryKey: ["me"] });
        qc.invalidateQueries({ queryKey: ["cycles"] });
        qc.invalidateQueries({ queryKey: ["wallet"] });
      } else {
        toast(res.body.error ?? "خطا", "error");
      }
    },
  });

  const savePatch = useMutation({
    mutationFn: (payload: { agenda?: AgendaItem[]; sharedNotes?: string }) =>
      fetch(`/api/sessions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then((r) => r.json()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
  });

  const sendReview = useMutation({
    mutationFn: () =>
      fetch(`/api/sessions/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      }).then(async (r) => ({ ok: r.ok, body: await r.json() })),
    onSuccess: (res) => {
      if (res.ok) {
        toast("بازخورد ثبت شد و +۳۰ XP دریافت کردید!", "success");
        qc.invalidateQueries({ queryKey: ["session", id] });
        qc.invalidateQueries({ queryKey: ["me"] });
      } else {
        toast(res.body.error ?? "خطا در ثبت بازخورد", "error");
      }
    },
  });

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-16 w-72 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card h-64 animate-pulse bg-surface-muted/50" />
          <div className="card h-64 animate-pulse bg-surface-muted/50" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="card p-8 text-center text-sm text-ink-soft">
        جلسه پیدا نشد یا به آن دسترسی ندارید.
      </div>
    );
  }

  const remaining = left ?? totalSeconds;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const pct = totalSeconds > 0 ? remaining / totalSeconds : 0;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  function toggleAgenda(idx: number) {
    const next = agenda.map((item, i) => (i === idx ? { ...item, done: !item.done } : item));
    setAgenda(next);
    savePatch.mutate({ agenda: next });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-brand"
        >
          <ArrowRight size={14} />
          بازگشت به داشبورد
        </Link>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
          {session.isProvider ? "نقش شما: مدرس" : "نقش شما: یادگیرنده"}
        </span>
      </div>

      <header className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-ink-soft">اتاق جلسه هوشمند</p>
            <h1 className="mt-1 text-2xl font-bold text-ink">{session.skill.titleFa}</h1>
            <p className="mt-1 text-sm text-ink-soft">
              <strong className="text-ink">{session.provider.name}</strong> آموزش می‌دهد به{" "}
              <strong className="text-ink">{session.receiver.name}</strong>
              {session.locationOrLink ? ` · ${session.locationOrLink}` : ""}
            </p>
          </div>
          <div className="rounded-2xl border border-amber/35 bg-amber-soft/65 px-4 py-2.5 text-xs">
            <p className="text-amber-ink">محاسبه شفاف اعتبار</p>
            <p className="tabular mt-0.5 font-bold text-ink">
              {session.durationUnits} ساعت × {session.tierMultiplier} ={" "}
              {session.creditAmount.toFixed(2)} اعتبار زمان
            </p>
            <p className="mt-0.5 text-[11px] text-ink-soft">پاداش: +۱۲۰ XP مدرس / +۶۰ XP یادگیرنده</p>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {/* Circular Animated Pomodoro Timer */}
        <div className="card flex flex-col items-center justify-center p-6">
          <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <Clock size={14} className="text-brand" />
            تایمر پومودورو ({session.durationUnits === 0.5 ? "۳۰" : "۶۰"} دقیقه)
          </p>

          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg className="-rotate-90 h-36 w-36" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="var(--line)"
                strokeWidth="8"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="var(--brand)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: "stroke-dashoffset 0.5s linear" }}
              />
            </svg>
            <span className="tabular absolute text-3xl font-bold text-ink">
              {mm}:{ss}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => setRunning((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? "توقف" : "شروع / ادامه"}
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setLeft(totalSeconds);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs text-ink-soft hover:text-ink"
              title="بازنشانی"
            >
              <RotateCcw size={14} />
              ریست
            </button>
          </div>
        </div>

        {/* 6-Digit OTP Check-In & Settlement Card */}
        <div className="card flex flex-col justify-between space-y-4 p-5">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">چک‌این ۶ رقمی و تسویه</p>
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
                وضعیت: {sessionStatusFa(session.status)}
              </span>
            </div>

            {session.status === "SCHEDULED" && !session.isProvider && (
              <div className="mt-4 rounded-2xl border border-brand/30 bg-brand-soft/60 p-4 text-center">
                <p className="text-xs text-ink-soft">کد ۶ رقمی شروع جلسه را به مدرس بدهید:</p>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="tabular text-3xl font-bold tracking-[0.25em] text-brand">
                    {session.startOtp}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(session.startOtp);
                      toast("کد چک‌این کپی شد", "info");
                    }}
                    className="rounded-lg bg-surface p-2 text-ink-soft hover:text-brand"
                    title="کپی کد"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
            )}

            {session.status === "SCHEDULED" && session.isProvider && (
              <div className="mt-4 space-y-2.5">
                <p className="text-xs text-ink-soft">
                  کد ۶ رقمی را از یادگیرنده ({session.receiver.name}) بگیرید و اینجا وارد کنید:
                </p>
                <div className="flex gap-2">
                  <input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    inputMode="numeric"
                    className="input-editorial tabular flex-1 text-center text-lg tracking-[0.35em]"
                    placeholder="------"
                  />
                  <button
                    disabled={checkin.isPending || otp.length !== 6}
                    onClick={() => checkin.mutate()}
                    className="rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                  >
                    ثبت چک‌این
                  </button>
                </div>
              </div>
            )}

            {session.status === "CHECKED_IN" && (
              <div className="mt-4 rounded-2xl border border-emerald/30 bg-emerald-soft/75 p-3.5 text-xs text-emerald-ink">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck size={15} />
                  چک‌این انجام شد! در حال برگزاری جلسه
                </p>
                <p className="mt-1 text-ink-soft">
                  پس از پایان جلسه، گیرنده تایید نهایی را می‌زند؛ در صورت عدم واکنش تا ۷۲ ساعت اعتبار خودکار آزاد می‌شود.
                </p>
              </div>
            )}

            {session.status === "COMPLETED" && (
              <div className="mt-4 rounded-2xl border border-emerald/30 bg-emerald-soft p-3.5 text-xs font-semibold text-emerald-ink">
                این جلسه تکمیل و {session.creditAmount.toFixed(2)} اعتبار زمان به مدرس تسویه شده است.
              </div>
            )}
          </div>

          {session.status === "CHECKED_IN" && (
            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              {!session.isProvider && (
                <button
                  disabled={complete.isPending}
                  onClick={() => complete.mutate()}
                  className="flex-1 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {complete.isPending ? "در حال تسویه…" : "تایید پایان و آزادسازی اعتبار"}
                </button>
              )}
              <button
                disabled={auto.isPending}
                onClick={() => auto.mutate()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-medium text-ink hover:border-brand/40 disabled:opacity-60"
              >
                <FastForward size={13} className="text-amber-ink" />
                شبیه‌سازی گذشت ۷۲ ساعت (دمو)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Shared Interactive Agenda & Notes */}
      <section className="card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">دستور جلسه و چک‌لیست مشترک</h2>
          <span className="tabular text-xs text-ink-soft">
            {agenda.filter((a) => a.done).length} از {agenda.length} تکمیل‌شده
          </span>
        </div>

        <ul className="space-y-1.5">
          {agenda.map((item, idx) => (
            <li key={`${item.text}-${idx}`}>
              <button
                type="button"
                onClick={() => toggleAgenda(idx)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface-muted/40 px-3 py-2 text-start text-sm transition hover:border-brand/40"
              >
                {item.done ? (
                  <CheckSquare size={16} className="shrink-0 text-emerald" />
                ) : (
                  <Square size={16} className="shrink-0 text-ink-soft" />
                )}
                <span className={item.done ? "line-through text-ink-soft" : "text-ink"}>
                  {item.text}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            یادداشت‌ها و لینک‌های مشترک جلسه
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-editorial min-h-28"
            placeholder="خلاصه نکات، لینک تمرین‌ها یا منابع پیشنهادی..."
          />
          <button
            disabled={savePatch.isPending}
            onClick={() => {
              savePatch.mutate(
                { sharedNotes: notes },
                { onSuccess: () => toast("یادداشت ذخیره شد", "success") }
              );
            }}
            className="mt-2 rounded-xl bg-brand-soft px-4 py-2 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
          >
            ذخیره یادداشت مشترک
          </button>
        </div>
      </section>

      {/* Post-completion Peer Review (feeds Unique-Peer Trust Score + 30 XP) */}
      {session.status === "COMPLETED" && !session.isProvider && (
        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink">ثبت امتیاز و بازخورد به مدرس</h2>
          {session.hasReviewed ? (
            <p className="mt-2 text-xs text-emerald-ink">
              بازخورد شما برای این جلسه ثبت شده است.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className="p-1"
                    aria-label={`${n} ستاره`}
                  >
                    <Star
                      size={22}
                      className={n <= rating ? "fill-amber text-amber" : "text-line"}
                    />
                  </button>
                ))}
                <span className="tabular ms-2 text-xs font-semibold text-ink-soft">{rating} از ۵</span>
              </div>
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="input-editorial"
                placeholder="تجربه یادگیری‌تان را بنویسید (+۳۰ XP پاداش بازخورد)..."
              />
              <button
                disabled={sendReview.isPending}
                onClick={() => sendReview.mutate()}
                className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
              >
                ثبت بازخورد (+۳۰ XP)
              </button>
            </div>
          )}
        </section>
      )}

      <CelebrationModal
        open={celebration.open}
        onClose={() => setCelebration((c) => ({ ...c, open: false }))}
        badges={celebration.badges}
        leveledUp={celebration.leveledUp}
        newLevel={celebration.newLevel}
      />
    </div>
  );
}

function sessionStatusFa(s: string) {
  const map: Record<string, string> = {
    SCHEDULED: "در انتظار چک‌این",
    CHECKED_IN: "چک‌این شده",
    COMPLETED: "تکمیل و تسویه‌شده",
    DISPUTED: "اختلاف",
    CANCELLED: "لغوشده",
  };
  return map[s] ?? s;
}
