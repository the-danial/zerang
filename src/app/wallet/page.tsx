"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Clock,
  Lock,
  ShieldAlert,
  Flame,
  Award,
  Trophy,
  ArrowUpLeft,
  ArrowDownRight,
} from "lucide-react";
import { BADGE_CATALOG, formatFaDateTime, levelFromXp } from "@/lib/utils";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { fireConfetti } from "@/components/gamification/celebration";
import { TiltCard3D } from "@/components/three/tilt-card-3d";

type Wallet = {
  balances: { available: number; escrow: number };
  creditLimit: number;
  entries: {
    id: string;
    delta: number;
    bucket: string;
    entryType: string;
    description: string;
    createdAt: string;
  }[];
};

type Me = {
  user: {
    id: string;
    name: string;
    xp: number;
    level: number;
    streakWeeks: number;
    studentId: string;
    major: string;
  } | null;
  badges: { badgeCode: string }[];
};

type Board = {
  rows: {
    id: string;
    name: string;
    major: string;
    uniquePeers: number;
    taughtHours: number;
    trustScore: number;
    level: number;
  }[];
};

const TYPE_META: Record<string, { label: string; badgeCls: string }> = {
  ESCROW_LOCK: { label: "قفل امانت", badgeCls: "bg-brand-soft text-brand" },
  SESSION_SETTLE: { label: "تسویه جلسه", badgeCls: "bg-emerald-soft text-emerald-ink" },
  ESCROW_REFUND: { label: "بازگشت امانت", badgeCls: "bg-amber-soft text-amber-ink" },
  BONUS: { label: "اعتبار هدیه", badgeCls: "bg-surface-muted text-ink-soft" },
};

export default function WalletPage() {
  const wallet = useQuery<Wallet>({
    queryKey: ["wallet"],
    queryFn: () => fetch("/api/wallet/ledger").then((r) => r.json()),
  });
  const me = useQuery<Me>({
    queryKey: ["me"],
    queryFn: () => fetch("/api/auth/me").then((r) => r.json()),
  });
  const board = useQuery<Board>({
    queryKey: ["board"],
    queryFn: () => fetch("/api/leaderboard").then((r) => r.json()),
  });

  if (me.isLoading || wallet.isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-28 animate-pulse bg-surface-muted/50" />
          ))}
        </div>
        <div className="card h-48 animate-pulse bg-surface-muted/50" />
      </div>
    );
  }

  if (!me.data?.user || !wallet.data?.balances) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-soft">برای مشاهده کیف زمان وارد شوید.</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white">
          ورود
        </Link>
      </div>
    );
  }

  const lvl = levelFromXp(me.data.user.xp);
  const ownedSet = new Set(me.data.badges.map((b) => b.badgeCode));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">کیف پول اعتبار زمان و گیمیفیکیشن</h1>
        <p className="mt-1 text-sm text-ink-soft">
          موجودی به‌صورت بلادرنگ از دفترکل دوطرفه تغییرناپذیر (Double-Entry Ledger) تجمیع می‌شود.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <TiltCard3D>
          <div className="card card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-soft">موجودی آزاد (Available)</span>
              <Clock size={16} className="text-brand" />
            </div>
            <p className="mt-2 text-3xl font-black text-brand">
              <AnimatedNumber value={wallet.data.balances.available} decimals={2} />
            </p>
            <p className="mt-1 text-[11px] text-ink-soft">قابل خرج در جلسات و زنجیره‌ها</p>
          </div>
        </TiltCard3D>

        <TiltCard3D>
          <div className="card card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-soft">در امانت (Escrow)</span>
              <Lock size={16} className="text-amber-ink" />
            </div>
            <p className="mt-2 text-3xl font-black text-ink">
              <AnimatedNumber value={wallet.data.balances.escrow} decimals={2} />
            </p>
            <p className="mt-1 text-[11px] text-ink-soft">آزادسازی خودکار پس از تایید جلسه</p>
          </div>
        </TiltCard3D>

        <TiltCard3D>
          <div className="card card-interactive p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-soft">سقف اعتبار شروع (Overdraft)</span>
              <ShieldAlert size={16} className="text-spark" />
            </div>
            <p className="mt-2 text-3xl font-black text-spark" dir="ltr">
              <AnimatedNumber value={wallet.data.creditLimit} decimals={1} />
            </p>
            <p className="mt-1 text-[11px] text-ink-soft">رفع بن‌بست شروع سرد برای دانشجویان جدید</p>
          </div>
        </TiltCard3D>
      </section>

      {/* XP, Level, Streak & Badges */}
      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                سطح {lvl.current.level}
              </span>
              <h2 className="text-base font-bold text-ink">{lvl.current.name}</h2>
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              {lvl.next
                ? `${lvl.next.xp - me.data.user.xp} XP تا سطح «${lvl.next.name}»`
                : "بالاترین سطح فعلی را فتح کردید!"}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <motion.div
              animate={{ scale: [1, 1.07, 1] }}
              transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
              className="flex items-center gap-1.5 rounded-full bg-rose-soft px-3 py-1.5 text-xs font-semibold text-rose-ink"
            >
              <Flame size={14} />
              <span className="tabular">{me.data.user.streakWeeks}</span> هفته استریک
            </motion.div>
            <div className="text-end">
              <p className="tabular text-xl font-bold text-ink">{me.data.user.xp} XP</p>
            </div>
          </div>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(lvl.progress * 100)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
            className="h-full rounded-full bg-brand"
          />
        </div>

        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold text-ink-soft">نشان‌های دستاورد (Badges)</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(BADGE_CATALOG).map(([code, meta]) => {
              const unlocked = ownedSet.has(code);
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => unlocked && fireConfetti()}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-start transition ${
                    unlocked
                      ? "border-amber/40 bg-amber-soft/65 hover:bg-amber-soft"
                      : "border-line bg-surface-muted/40 opacity-60"
                  }`}
                >
                  <Award
                    size={18}
                    className={`mt-0.5 shrink-0 ${unlocked ? "text-amber-ink" : "text-ink-soft"}`}
                  />
                  <div>
                    <p className="text-xs font-bold text-ink">{meta.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">{meta.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Immutable Ledger Table */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">دفترکل تراکنش‌ها (Immutable Ledger)</h2>
          <span className="tabular text-xs text-ink-soft">{wallet.data.entries.length} ردیف</span>
        </div>
        <ul>
          {wallet.data.entries.map((e) => {
            const meta = TYPE_META[e.entryType] ?? {
              label: e.entryType,
              badgeCls: "bg-surface-muted text-ink-soft",
            };
            const positive = e.delta >= 0;
            return (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm last:border-0 hover:bg-surface-muted/35"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                      positive ? "bg-emerald-soft text-emerald-ink" : "bg-rose-soft text-rose-ink"
                    }`}
                  >
                    {positive ? <ArrowDownRight size={14} /> : <ArrowUpLeft size={14} />}
                  </span>
                  <div>
                    <p className="font-medium text-ink">{e.description}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-ink-soft">
                      <span className={`rounded-full px-2 py-0.5 font-medium ${meta.badgeCls}`}>
                        {meta.label}
                      </span>
                      <span>کیف: {e.bucket === "ESCROW" ? "امانت" : "آزاد"}</span>
                      <span className="tabular">{formatFaDateTime(e.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <span
                  dir="ltr"
                  className={`tabular text-base font-bold ${
                    positive ? "text-emerald-ink" : "text-rose-ink"
                  }`}
                >
                  {e.delta > 0 ? "+" : ""}
                  {e.delta.toFixed(2)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Anti-Farming Unique-Peer Leaderboard */}
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-amber-ink" />
            <h2 className="text-sm font-bold text-ink">جدول رده‌بندی پردیس (ضد فارمینگ)</h2>
          </div>
          <span className="text-[11px] text-ink-soft">مرتب‌شده بر اساس همتایان متمایز + ساعت تدریس</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted/50 text-xs text-ink-soft">
              <tr>
                <th className="px-5 py-2.5 text-start font-medium">رتبه و دانشجو</th>
                <th className="px-3 py-2.5 font-medium">همتای متمایز</th>
                <th className="px-3 py-2.5 font-medium">ساعت تدریس</th>
                <th className="px-5 py-2.5 font-medium">امتیاز اعتماد</th>
              </tr>
            </thead>
            <tbody>
              {(board.data?.rows ?? []).map((r, i) => (
                <tr key={r.id} className="border-t border-line hover:bg-surface-muted/30">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`tabular flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          i === 0
                            ? "bg-amber-soft text-amber-ink"
                            : i === 1
                              ? "bg-brand-soft text-brand"
                              : "bg-surface-muted text-ink-soft"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-semibold text-ink">{r.name}</p>
                        <p className="text-[11px] text-ink-soft">
                          {r.major} · سطح {r.level}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="tabular px-3 py-3 text-center font-semibold">{r.uniquePeers}</td>
                  <td className="tabular px-3 py-3 text-center font-semibold">{r.taughtHours}</td>
                  <td className="tabular px-5 py-3 text-center font-semibold text-emerald-ink">
                    {r.trustScore.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
