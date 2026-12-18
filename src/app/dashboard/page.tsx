"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  MessageCircle,
  ArrowLeft,
  Flame,
  ShieldCheck,
  Clock,
  Lock,
  X,
  Search,
} from "lucide-react";
import type { DiscoveredCycle } from "@/lib/services/matching.service";
import type { GraphCycle, GraphEdgeData } from "@/components/graph/cycle-graph";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { useToast } from "@/components/ui/toast";
import { TiltCard3D } from "@/components/three/tilt-card-3d";
import { tierMultiplier } from "@/lib/utils";

const CycleGraph = dynamic(
  () => import("@/components/graph/cycle-graph").then((m) => m.CycleGraph),
  { ssr: false, loading: () => <div className="h-88 animate-pulse rounded-2xl bg-surface-muted" /> }
);

type Me = {
  user: {
    id: string;
    name: string;
    xp: number;
    level: number;
    streakWeeks: number;
    trustScore: number;
    creditLimit: number;
  } | null;
  balances?: { available: number; escrow: number };
};

type Mine = {
  cycles: {
    id: string;
    status: string;
    matchScore: number;
    chatRoom: { id: string } | null;
    participants: {
      userId: string;
      accepted: boolean;
      user: {
        id: string;
        name: string;
        major: string;
        avatarColor: string;
        level: number;
        trustScore: number;
      };
    }[];
    sessions: {
      id: string;
      status: string;
      providerId: string;
      receiverId: string;
      skillId: string;
      creditAmount: number;
      tierMultiplier: number;
      durationUnits: number;
      skill: { id: string; titleFa: string; baseTier: number };
      provider: { id: string; name: string };
      receiver: { id: string; name: string };
    }[];
  }[];
};

type DirectSession = {
  id: string;
  cycleId: string | null;
  status: string;
  creditAmount: number;
  durationUnits: number;
  skill: { titleFa: string };
  provider: { id: string; name: string };
  receiver: { id: string; name: string };
};

export default function DashboardPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const me = useQuery<Me>({
    queryKey: ["me"],
    queryFn: () => fetch("/api/auth/me").then((r) => r.json()),
  });
  const mine = useQuery<Mine>({
    queryKey: ["cycles"],
    queryFn: () => fetch("/api/cycles/mine").then((r) => r.json()),
    enabled: Boolean(me.data?.user),
  });
  const mySessions = useQuery<{ sessions: DirectSession[] }>({
    queryKey: ["my-sessions"],
    queryFn: () => fetch("/api/sessions").then((r) => r.json()),
    enabled: Boolean(me.data?.user),
  });

  const discover = useMutation({
    mutationFn: () => fetch("/api/matching/discover", { method: "POST" }).then((r) => r.json()),
    onSuccess: (data) => {
      setPicked(0);
      setPreviewSimCycle(null);
      const count = data?.cycles?.length ?? 0;
      toast(count > 0 ? `${count} زنجیره بهینه کشف شد` : "زنجیره جدیدی یافت نشد", "info");
    },
  });

  const found: DiscoveredCycle[] = discover.data?.cycles ?? [];
  const [picked, setPicked] = useState(0);
  const [selectedLiveIdx, setSelectedLiveIdx] = useState(0);
  const [previewSimCycle, setPreviewSimCycle] = useState<DiscoveredCycle | null>(null);
  const [inspectedEdge, setInspectedEdge] = useState<GraphEdgeData | null>(null);
  const [defaulterPick, setDefaulterPick] = useState<Record<string, string>>({});

  const activeDiscovered = previewSimCycle ?? (discover.isSuccess ? found[picked] ?? null : null);

  const liveCycle: GraphCycle | null = useMemo(() => {
    const cycles = mine.data?.cycles ?? [];
    const live = cycles[selectedLiveIdx] ?? cycles[0];
    if (!live) return null;
    return {
      userIds: live.participants.map((p) => p.userId),
      score: live.matchScore,
      nodes: live.participants.map((p) => ({
        id: p.user.id,
        name: p.user.name,
        major: p.user.major,
        avatarColor: p.user.avatarColor,
        level: p.user.level,
        trustScore: p.user.trustScore,
      })),
      edges: live.sessions.map((s) => ({
        id: s.id,
        sessionId: s.id,
        source: s.providerId,
        target: s.receiverId,
        skillId: s.skillId,
        skillTitle: s.skill.titleFa,
        tier: s.skill.baseTier,
        score: live.matchScore,
        status: s.status,
        creditAmount: s.creditAmount,
        providerName: s.provider.name,
        receiverName: s.receiver.name,
      })),
    };
  }, [mine.data, selectedLiveIdx]);

  const graphCycle: GraphCycle | null = useMemo(() => {
    if (activeDiscovered) {
      return {
        userIds: activeDiscovered.userIds,
        score: activeDiscovered.score,
        nodes: activeDiscovered.nodes,
        edges: activeDiscovered.edges.map((e) => ({
          ...e,
          status: "PROPOSED",
          creditAmount: tierMultiplier(e.tier),
          providerName: activeDiscovered.nodes.find((n) => n.id === e.source)?.name,
          receiverName: activeDiscovered.nodes.find((n) => n.id === e.target)?.name,
        })),
      };
    }
    return liveCycle;
  }, [activeDiscovered, liveCycle]);

  async function propose(cycle: DiscoveredCycle) {
    const res = await fetch("/api/cycles/propose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userIds: cycle.userIds,
        matchScore: cycle.score,
        edges: cycle.edges.map((e) => ({
          source: e.source,
          target: e.target,
          skillId: e.skillId,
          tier: e.tier,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error ?? "پیشنهاد زنجیره ثبت نشد", "error");
      return;
    }
    toast("زنجیره پیشنهاد شد و در انتظار تایید اعضاست", "success");
    setPreviewSimCycle(null);
    discover.reset();
    await qc.invalidateQueries({ queryKey: ["cycles"] });
  }

  async function accept(id: string) {
    const res = await fetch(`/api/cycles/${id}/accept`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error ?? "تایید زنجیره ناموفق بود", "error");
      return;
    }
    toast(
      data.locked
        ? "همه اعضا تایید کردند و اعتبار امانت قفل شد!"
        : `تایید شما ثبت شد (${data.acceptedCount}/${data.totalCount})`,
      "success"
    );
    await qc.invalidateQueries({ queryKey: ["cycles"] });
    await qc.invalidateQueries({ queryKey: ["me"] });
  }

  async function degrade(id: string, userId?: string) {
    const res = await fetch(`/api/cycles/${id}/simulate-default`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error ?? "شبیه‌سازی بدقولی ناموفق بود", "error");
      return;
    }
    toast(
      `بدقولی «${data.defaulterName}» شبیه‌سازی شد؛ ${data.refunds?.length ?? 0} امانت بازگردانده شد.`,
      "info"
    );
    await qc.invalidateQueries({ queryKey: ["cycles"] });
    await qc.invalidateQueries({ queryKey: ["me"] });
    await qc.invalidateQueries({ queryKey: ["wallet"] });
  }

  if (me.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-64 animate-pulse rounded-2xl bg-surface-muted" />
        <div className="grid gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-24 animate-pulse bg-surface-muted/50" />
          ))}
        </div>
        <div className="card h-96 animate-pulse bg-surface-muted/50" />
      </div>
    );
  }

  if (!me.data?.user) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-soft">برای مشاهده داشبورد و کشف زنجیره‌ها وارد شوید.</p>
        <Link
          href="/login"
          className="brutal-btn mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white"
        >
          ورود به زرنگ
          <ArrowLeft size={15} />
        </Link>
      </div>
    );
  }

  const u = me.data.user;
  const b = me.data.balances ?? { available: 0, escrow: 0 };
  const directSessions = (mySessions.data?.sessions ?? []).filter((s) => !s.cycleId);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-ink-soft">سلام {u.name} · سطح {u.level}</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-ink">داشبورد و زنجیره‌های هوشمند</h1>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:border-brand/40"
        >
          <Search size={14} className="text-brand" />
          جستجو در بازار مهارت‌ها
        </Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="اعتبار آزاد"
          value={b.available}
          decimals={2}
          hint={
            <>
              سقف شروع:{" "}
              <span dir="ltr" className="inline-block tabular">
                {u.creditLimit.toFixed(1)}
              </span>
            </>
          }
          icon={Clock}
          tone="brand"
        />
        <StatCard
          label="در امانت (Escrow)"
          value={b.escrow}
          decimals={2}
          hint="بلوکه در زنجیره‌ها"
          icon={Lock}
          tone="amber"
        />
        <StatCard
          label="امتیاز اعتماد"
          value={u.trustScore}
          decimals={2}
          hint="مبتنی بر همتای متمایز"
          icon={ShieldCheck}
          tone="emerald"
        />
        <StatCard
          label="استریک هفتگی"
          value={u.streakWeeks}
          decimals={0}
          hint="هفته فعالیت پیاپی"
          icon={Flame}
          tone="rose"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.45fr_0.9fr]">
        <div className="card p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">
                {previewSimCycle
                  ? "پیش‌نمایش زنجیره شبیه‌سازی What-If"
                  : discover.isSuccess
                    ? "زنجیره‌های پیشنهادی کشف‌شده"
                    : "گراف زنجیره فعال"}
              </h2>
              <p className="text-[11px] text-ink-soft">
                الگوریتم DFS وزن‌دار (تطبیق مهارت، زمان آزاد، اعتماد و هم‌سطحی)
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(discover.isSuccess || previewSimCycle) && (
                <button
                  onClick={() => {
                    discover.reset();
                    setPreviewSimCycle(null);
                  }}
                  className="rounded-xl border border-line px-3 py-1.5 text-xs text-ink-soft hover:text-ink"
                >
                  بازگشت به زنجیره فعال
                </button>
              )}
              <button
                onClick={() => discover.mutate()}
                disabled={discover.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-brand-hover disabled:opacity-60"
              >
                <RefreshCw size={13} className={discover.isPending ? "animate-spin" : ""} />
                {discover.isPending ? "در حال کشف…" : "کشف زنجیره تازه"}
              </button>
            </div>
          </div>

          <CycleGraph
            cycle={graphCycle}
            currentUserId={u.id}
            onSelectEdge={(edge) => setInspectedEdge(edge)}
          />

          {discover.isSuccess && found.length > 0 && !previewSimCycle && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {found.map((c, i) => (
                <button
                  key={c.userIds.join("-")}
                  onClick={() => setPicked(i)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                    i === picked
                      ? "bg-brand text-white shadow-xs"
                      : "border border-line bg-surface-muted/70 text-ink hover:bg-surface-muted"
                  }`}
                >
                  {c.nodes.map((n) => n.name.split(" ")[0]).join(" ← ")} · امتیاز {c.score}
                </button>
              ))}
            </div>
          )}

          {activeDiscovered && !previewSimCycle && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-brand/25 bg-brand-soft/60 px-3.5 py-2.5">
              <span className="text-xs text-ink">
                امتیاز تطبیق زنجیره: <strong className="tabular">{activeDiscovered.score}</strong> ({activeDiscovered.nodes.length} نفره)
              </span>
              <button
                onClick={() => propose(activeDiscovered)}
                className="rounded-xl bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
              >
                پیشنهاد این زنجیره به اعضا
              </button>
            </div>
          )}
        </div>

        <WhatIf
          onPreview={(cycle) => setPreviewSimCycle(cycle)}
          onPropose={(cycle) => propose(cycle)}
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">زنجیره‌های من</h2>
          {(mine.data?.cycles?.length ?? 0) > 1 && (
            <span className="text-xs text-ink-soft">برای نمایش روی گراف، زنجیره را انتخاب کنید</span>
          )}
        </div>

        {(mine.data?.cycles ?? []).map((c, idx) => {
          const myPart = c.participants.find((p) => p.userId === u.id);
          const acceptedCount = c.participants.filter((p) => p.accepted).length;
          const selectedDefaulter = defaulterPick[c.id] ?? u.id;

          return (
            <motion.article
              key={c.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28, delay: idx * 0.04 }}
              className={`card p-4 md:p-5 ${selectedLiveIdx === idx ? "ring-1 ring-brand/30" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        discover.reset();
                        setPreviewSimCycle(null);
                        setSelectedLiveIdx(idx);
                      }}
                      className="text-sm font-bold text-ink hover:text-brand"
                    >
                      {c.participants.map((p) => p.user.name.split(" ")[0]).join(" ← ")}
                    </button>
                    <StatusPill status={c.status} />
                    <span className="tabular rounded-full bg-surface-muted px-2 py-0.5 text-[11px] text-ink-soft">
                      امتیاز {c.matchScore.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    تایید اعضا: {acceptedCount} از {c.participants.length}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {c.chatRoom && (
                    <Link
                      href="/chat"
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/40"
                    >
                      <MessageCircle size={13} className="text-brand" />
                      چت زنجیره
                    </Link>
                  )}

                  {c.status === "PROPOSED" && !myPart?.accepted && (
                    <button
                      onClick={() => accept(c.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
                    >
                      <CheckCircle2 size={13} />
                      تایید و قفل امانت
                    </button>
                  )}

                  {c.status === "PROPOSED" && myPart?.accepted && (
                    <span className="rounded-xl bg-emerald-soft px-3 py-1.5 text-xs font-medium text-emerald-ink">
                      تایید شما ثبت شد
                    </span>
                  )}

                  {c.status !== "DEGRADED" && c.status !== "COMPLETED" && (
                    <div className="flex items-center gap-1.5 rounded-xl border border-rose/25 bg-rose-soft/50 p-1">
                      <select
                        value={selectedDefaulter}
                        onChange={(e) =>
                          setDefaulterPick((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        className="rounded-lg bg-transparent px-1.5 py-0.5 text-[11px] text-rose-ink outline-none"
                        aria-label="انتخاب عضو متخلف"
                      >
                        {c.participants.map((p) => (
                          <option key={p.userId} value={p.userId}>
                            {p.user.name.split(" ")[0]}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => degrade(c.id, selectedDefaulter)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90"
                      >
                        <ShieldAlert size={12} />
                        تست بدقولی
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {c.sessions.map((s) => (
                  <Link
                    key={s.id}
                    href={`/sessions/${s.id}`}
                    className="flex items-center justify-between rounded-xl border border-line bg-surface-muted/45 px-3 py-2 text-xs transition hover:border-brand/40 hover:bg-surface"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">
                        {s.provider.name.split(" ")[0]} ← {s.receiver.name.split(" ")[0]}
                      </p>
                      <p className="truncate text-[11px] text-ink-soft">
                        {s.skill.titleFa} · <span className="tabular">{s.creditAmount}</span> اعتبار
                      </p>
                    </div>
                    <SessionStatusTag status={s.status} />
                  </Link>
                ))}
              </div>
            </motion.article>
          );
        })}

        {mine.data && mine.data.cycles.length === 0 && (
          <div className="card p-6 text-center text-sm text-ink-soft">
            هنوز عضو زنجیره‌ای نیستید. روی «کشف زنجیره تازه» کلیک کنید یا در اکسپلور جستجو کنید.
          </div>
        )}
      </section>

      {directSessions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-ink">جلسات مستقیم من</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {directSessions.map((s) => (
              <Link
                key={s.id}
                href={`/sessions/${s.id}`}
                className="card card-interactive flex items-center justify-between p-4 text-xs"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{s.skill.titleFa}</p>
                  <p className="mt-1 text-ink-soft">
                    {s.provider.name} ← {s.receiver.name} · <span className="tabular">{s.creditAmount}</span> اعتبار
                  </p>
                </div>
                <SessionStatusTag status={s.status} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* RTL Slide-Over Edge Inspection Drawer */}
      <AnimatePresence>
        {inspectedEdge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-xs"
            onClick={() => setInspectedEdge(null)}
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="glass h-full w-full max-w-sm border-e border-line p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">بازرسی یال زنجیره</h3>
                <button
                  onClick={() => setInspectedEdge(null)}
                  className="rounded-full p-1.5 text-ink-soft hover:bg-surface-muted"
                  aria-label="بستن"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="mt-5 space-y-4 text-sm">
                <div className="card p-4">
                  <p className="text-xs text-ink-soft">مهارت انتقالی</p>
                  <p className="mt-1 text-lg font-bold text-brand">{inspectedEdge.skillTitle}</p>
                  <p className="mt-2 text-xs text-ink-soft">
                    مدرس: <strong className="text-ink">{inspectedEdge.providerName ?? "عضو"}</strong>
                  </p>
                  <p className="mt-1 text-xs text-ink-soft">
                    یادگیرنده: <strong className="text-ink">{inspectedEdge.receiverName ?? "عضو"}</strong>
                  </p>
                </div>

                <div className="card space-y-2 p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-soft">ارزش اعتبار زمان</span>
                    <span className="tabular font-bold text-ink">
                      {(inspectedEdge.creditAmount ?? tierMultiplier(inspectedEdge.tier)).toFixed(2)} ساعت
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">سطح مهارت</span>
                    <span className="font-semibold text-amber-ink">
                      Tier {inspectedEdge.tier} (×{tierMultiplier(inspectedEdge.tier)})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-soft">وضعیت</span>
                    <SessionStatusTag status={inspectedEdge.status ?? "PROPOSED"} />
                  </div>
                </div>

                {inspectedEdge.sessionId ? (
                  <Link
                    href={`/sessions/${inspectedEdge.sessionId}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-hover"
                  >
                    ورود به اتاق جلسه هوشمند
                    <ArrowLeft size={15} />
                  </Link>
                ) : (
                  <p className="text-xs text-ink-soft">
                    این یال متعلق به زنجیره کشف‌شده است. پس از پیشنهاد و تایید، اتاق جلسه ساخته می‌شود.
                  </p>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({
  label,
  value,
  decimals,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  decimals: number;
  hint: React.ReactNode;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone: "brand" | "amber" | "emerald" | "rose";
}) {
  const toneClasses = {
    brand: "bg-brand-soft text-brand",
    amber: "bg-amber-soft text-amber-ink",
    emerald: "bg-emerald-soft text-emerald-ink",
    rose: "bg-rose-soft text-rose-ink",
  }[tone];

  return (
    <TiltCard3D>
      <div className="card card-interactive p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink-soft">{label}</span>
          <span className={`flex h-7 w-7 items-center justify-center rounded-xl ${toneClasses}`}>
            <Icon size={14} />
          </span>
        </div>
        <p className="mt-2 text-2xl font-black text-ink">
          <AnimatedNumber value={value} decimals={decimals} />
        </p>
        <p className="mt-0.5 text-[11px] text-ink-soft">{hint}</p>
      </div>
    </TiltCard3D>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    PROPOSED: { label: "پیشنهادی", cls: "bg-amber-soft text-amber-ink" },
    LOCKED_ESCROW: { label: "امانت قفل", cls: "bg-brand-soft text-brand" },
    IN_PROGRESS: { label: "در جریان", cls: "bg-brand-soft text-brand" },
    COMPLETED: { label: "تکمیل شده", cls: "bg-emerald-soft text-emerald-ink" },
    DEGRADED: { label: "ناقص (بازگشت امانت)", cls: "bg-rose-soft text-rose-ink" },
    EXPIRED: { label: "منقضی", cls: "bg-surface-muted text-ink-soft" },
  };
  const info = map[status] ?? { label: status, cls: "bg-surface-muted text-ink-soft" };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

function SessionStatusTag({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    PROPOSED: { label: "پیشنهادی", cls: "bg-surface-muted text-ink-soft" },
    SCHEDULED: { label: "برنامه‌ریزی", cls: "bg-brand-soft text-brand" },
    CHECKED_IN: { label: "چک‌این شده", cls: "bg-amber-soft text-amber-ink" },
    COMPLETED: { label: "تسویه‌شده", cls: "bg-emerald-soft text-emerald-ink" },
    CANCELLED: { label: "لغوشده", cls: "bg-rose-soft text-rose-ink" },
  };
  const info = map[status] ?? { label: status, cls: "bg-surface-muted text-ink-soft" };
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

function WhatIf({
  onPreview,
  onPropose,
}: {
  onPreview: (cycle: DiscoveredCycle) => void;
  onPropose: (cycle: DiscoveredCycle) => void;
}) {
  const [filter, setFilter] = useState("");
  const [activeSkillId, setActiveSkillId] = useState<string | null>(null);

  const catalog = useQuery<{ catalog: { id: string; titleFa: string; baseTier: number; category: string }[] }>({
    queryKey: ["catalog"],
    queryFn: () => fetch("/api/profile/skills").then((r) => r.json()),
  });

  const sim = useMutation({
    mutationFn: (skillId: string) =>
      fetch("/api/matching/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId }),
      }).then((r) => r.json()),
  });

  const skills = (catalog.data?.catalog ?? []).filter((s) =>
    filter ? s.titleFa.includes(filter) || s.category.includes(filter) : true
  );

  const newCycles: DiscoveredCycle[] = sim.data?.newCycles ?? [];

  return (
    <div className="card flex flex-col p-4 md:p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-soft text-amber-ink">
          <Sparkles size={14} />
        </span>
        <div>
          <h2 className="text-sm font-bold text-ink">شبیه‌ساز What-If</h2>
          <p className="text-[11px] text-ink-soft">اگر یک مهارت اضافه کنم چه زنجیره‌هایی باز می‌شود؟</p>
        </div>
      </div>

      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="فیلتر مهارت‌ها (مثلاً عکاسی، UI/UX)..."
        className="input-editorial mt-3 py-1.5 text-xs"
      />

      <div className="mt-2.5 max-h-52 space-y-1 overflow-auto pe-1">
        {skills.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setActiveSkillId(s.id);
              sim.mutate(s.id);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-start text-xs transition ${
              activeSkillId === s.id
                ? "bg-brand-soft font-semibold text-brand"
                : "hover:bg-surface-muted"
            }`}
          >
            <span>{s.titleFa}</span>
            <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] text-ink-soft ring-1 ring-line">
              Tier {s.baseTier}
            </span>
          </button>
        ))}
      </div>

      {sim.isPending && (
        <p className="mt-3 text-xs text-ink-soft">در حال محاسبه مسیرهای گراف...</p>
      )}

      {sim.data && !sim.isPending && (
        <div className="mt-3 rounded-xl border border-line bg-surface-muted/60 p-3 text-xs">
          <p className="text-ink">
            با افزودن «<strong>{sim.data.skill?.titleFa}</strong>»، تعداد{" "}
            <span className="tabular font-bold text-brand">{newCycles.length}</span> زنجیره تازه
            باز می‌شود.
          </p>
          {newCycles.slice(0, 2).map((c) => (
            <div
              key={c.userIds.join("-")}
              className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-surface px-2.5 py-1.5 ring-1 ring-line"
            >
              <span className="truncate text-[11px]">
                {c.nodes.map((n) => n.name.split(" ")[0]).join(" ← ")}
              </span>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => onPreview(c)}
                  className="rounded-md bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand"
                >
                  نمایش
                </button>
                <button
                  onClick={() => onPropose(c)}
                  className="rounded-md bg-brand px-2 py-0.5 text-[10px] font-semibold text-white"
                >
                  پیشنهاد
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
