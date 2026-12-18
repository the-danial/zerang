"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Star,
  Sparkles,
  Clock,
  MapPin,
  BookOpen,
  RefreshCw,
} from "lucide-react";
import { CATEGORIES, MODE_FA, tierLabel, tierMultiplier } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

type Item = {
  id: string;
  mode: string;
  proficiency: string;
  isMine: boolean;
  inChainWithMe: boolean;
  matchScore: number;
  skill: {
    id: string;
    titleFa: string;
    category: string;
    baseTier: number;
    aliases: string[];
  };
  teacher: {
    id: string;
    studentId: string;
    name: string;
    major: string;
    avatarColor: string;
    trustScore: number;
    level: number;
  };
  courses: {
    id: string;
    title: string;
    description: string | null;
    durationUnits: number;
    syllabus: string[];
  }[];
};

export default function ExplorePage() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState("");
  const [tier, setTier] = useState("");
  const [mode, setMode] = useState("");
  const [duration, setDuration] = useState("");
  const [minTrust, setMinTrust] = useState("");
  const [chains, setChains] = useState(false);
  const [sort, setSort] = useState("match");
  const [bookingKey, setBookingKey] = useState<string | null>(null);
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (debounced) p.set("q", debounced);
    if (category) p.set("category", category);
    if (tier) p.set("tier", tier);
    if (mode) p.set("mode", mode);
    if (duration) p.set("duration", duration);
    if (minTrust) p.set("minTrust", minTrust);
    if (chains) p.set("chains", "1");
    p.set("sort", sort);
    return p.toString();
  }, [debounced, category, tier, mode, duration, minTrust, chains, sort]);

  const query = useQuery<{ items: Item[] }>({
    queryKey: ["search", params],
    queryFn: () => fetch(`/api/skills/search?${params}`).then((r) => r.json()),
  });

  async function book(item: Item, courseId?: string, units?: number) {
    const dur = units === 0.5 ? 0.5 : 1;
    const key = `${item.id}:${courseId ?? "direct"}`;
    setBookingKey(key);
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerId: item.teacher.id,
        skillId: item.skill.id,
        miniCourseId: courseId,
        durationUnits: dur,
        mode: item.mode === "ONLINE" || item.mode === "CAMPUS" ? item.mode : "BOTH",
      }),
    });
    const data = await res.json();
    setBookingKey(null);
    if (!res.ok) {
      toast(data.error ?? "رزرو جلسه ناموفق بود", "error");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["me"] });
    toast(`جلسه رزرو شد و ${data.credit} اعتبار در امانت قفل گردید`, "success");
    router.push(`/sessions/${data.id}`);
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">اکسپلور و بازار مهارت‌ها</h1>
        <p className="mt-1 text-sm text-ink-soft">
          جستجوی هوشمند روی عنوان، مترادف‌های فارسی و انگلیسی (مثل Photoshop یا ادیت عکس) و سرفصل دوره‌ها
        </p>
      </header>

      <div className="relative">
        <Search size={17} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجو: فتوشاپ، Photoshop، ادیت عکس، پایتون، IELTS..."
          className="input-editorial rounded-2xl py-3 pe-4 ps-11"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select className="filter-chip" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">همه دسته‌ها</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select className="filter-chip" value={tier} onChange={(e) => setTier(e.target.value)}>
          <option value="">همه سطوح</option>
          <option value="1">سطح ۱ · عمومی (×۱)</option>
          <option value="2">سطح ۲ · تخصصی (×۱.۲۵)</option>
          <option value="3">سطح ۳ · پیشرفته (×۱.۵)</option>
        </select>

        <select className="filter-chip" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">حضوری و آنلاین</option>
          <option value="CAMPUS">فقط حضوری در پردیس</option>
          <option value="ONLINE">فقط آنلاین</option>
        </select>

        <select className="filter-chip" value={duration} onChange={(e) => setDuration(e.target.value)}>
          <option value="">هر مدتی</option>
          <option value="0.5">مینی‌جلسه ۳۰ دقیقه‌ای</option>
          <option value="1">جلسه ۶۰ دقیقه‌ای</option>
        </select>

        <select className="filter-chip" value={minTrust} onChange={(e) => setMinTrust(e.target.value)}>
          <option value="">هر امتیاز اعتمادی</option>
          <option value="4.5">اعتماد ۴.۵+</option>
          <option value="4.8">اعتماد ۴.۸+</option>
        </select>

        <select className="filter-chip" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="match">بیشترین تطبیق</option>
          <option value="trust">بالاترین امتیاز اعتماد</option>
          <option value="cost">کمترین هزینه اعتبار</option>
          <option value="newest">جدیدترین</option>
        </select>

        <button
          onClick={() => setChains((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-medium transition ${
            chains
              ? "bg-brand text-white shadow-xs"
              : "border border-line bg-surface text-ink hover:border-brand/40"
          }`}
        >
          <RefreshCw size={12} />
          فقط مهارت‌هایی که همین الان با من زنجیره می‌سازند
        </button>
      </div>

      <div className="grid gap-3">
        {query.isLoading &&
          [1, 2, 3].map((i) => <div key={i} className="card h-32 animate-pulse bg-surface-muted/40" />)}

        {(query.data?.items ?? []).map((item, idx) => {
          const mult = tierMultiplier(item.skill.baseTier);
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28, delay: Math.min(idx * 0.03, 0.2) }}
              className="card card-interactive p-4 md:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ background: item.teacher.avatarColor }}
                    >
                      {item.teacher.name.slice(0, 1)}
                    </span>
                    <h2 className="text-base font-bold text-ink">{item.skill.titleFa}</h2>
                    <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-ink">
                      {tierLabel(item.skill.baseTier)} · ×{mult}
                    </span>
                    {item.inChainWithMe && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2.5 py-0.5 text-[11px] font-semibold text-emerald-ink">
                        <Sparkles size={11} />
                        سازگار با زنجیره شما
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
                    <Link
                      href={`/profile?student=${item.teacher.studentId}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {item.teacher.name}
                    </Link>
                    <span>{item.teacher.major}</span>
                    <span className="flex items-center gap-1 tabular">
                      <Star size={12} className="fill-amber text-amber" />
                      {item.teacher.trustScore.toFixed(2)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={12} />
                      {MODE_FA[item.mode] ?? item.mode}
                    </span>
                  </div>

                  <p className="text-[11px] text-ink-soft">
                    کلیدواژه‌ها: {item.skill.aliases.slice(0, 5).join(" · ")}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  {item.isMine ? (
                    <span className="rounded-xl bg-surface-muted px-3 py-1.5 text-xs font-medium text-ink-soft">
                      مهارت شما
                    </span>
                  ) : (
                    <>
                      <button
                        disabled={bookingKey !== null}
                        onClick={() => book(item)}
                        className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
                      >
                        {bookingKey === `${item.id}:direct` ? "در حال رزرو…" : "رزرو جلسه ۶۰ دقیقه‌ای"}
                      </button>
                      <span className="tabular text-[11px] text-ink-soft">
                        ۱ ساعت × {mult} = {mult.toFixed(2)} اعتبار · +۶۰ XP
                      </span>
                    </>
                  )}
                </div>
              </div>

              {item.courses.length > 0 && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {item.courses.map((c) => {
                    const cost = Math.round(mult * c.durationUnits * 100) / 100;
                    const busy = bookingKey === `${item.id}:${c.id}`;
                    return (
                      <div
                        key={c.id}
                        className="flex flex-col justify-between rounded-xl border border-line bg-surface-muted/45 p-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-semibold text-ink">
                              <BookOpen size={13} className="text-brand" />
                              {c.title}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-soft ring-1 ring-line">
                              <Clock size={10} />
                              {c.durationUnits === 0.5 ? "۳۰ دقیقه" : "۶۰ دقیقه"}
                            </span>
                          </div>
                          {c.description && (
                            <p className="mt-1 text-[11px] text-ink-soft">{c.description}</p>
                          )}
                          <p className="mt-1.5 text-[11px] text-ink-soft">
                            سرفصل: {c.syllabus.join(" · ")}
                          </p>
                        </div>
                        {!item.isMine && (
                          <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2">
                            <span className="tabular text-[11px] text-amber-ink">
                              هزینه: {cost.toFixed(2)} اعتبار
                            </span>
                            <button
                              disabled={bookingKey !== null}
                              onClick={() => book(item, c.id, c.durationUnits)}
                              className="font-semibold text-brand hover:underline disabled:opacity-60"
                            >
                              {busy ? "در حال ثبت…" : "رزرو این مینی‌دوره"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.article>
          );
        })}

        {query.data && query.data.items.length === 0 && (
          <div className="card p-8 text-center text-sm text-ink-soft">
            مهارتی با این فیلترها پیدا نشد. فیلترها را ساده‌تر کنید.
          </div>
        )}
      </div>

      <style jsx>{`
        :global(.filter-chip) {
          border-radius: 999px;
          border: 1.5px solid var(--line);
          background: var(--surface);
          color: var(--ink);
          padding: 0.45rem 0.85rem;
          outline: none;
        }
        :global(.filter-chip:focus) {
          border-color: var(--brand);
        }
      `}</style>
    </div>
  );
}
