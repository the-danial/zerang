"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  Sparkles,
  QrCode,
  RefreshCw,
  Compass,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { ZerangMascot } from "@/components/brand/zerang-mascot";
import { TiltCard3D } from "@/components/three/tilt-card-3d";
import { useToast } from "@/components/ui/toast";

const ZerangScene3D = dynamic(
  () => import("@/components/three/zerang-scene-3d").then((m) => m.ZerangScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] w-full animate-pulse rounded-3xl border-[1.5px] border-ink/20 bg-surface-muted sm:h-[410px]" />
    ),
  }
);

const DEMO_HOPS = [
  {
    id: 0,
    teacher: "علی رضایی",
    learner: "سارا محمدی",
    skill: "پایتون مقدماتی تا پروژه",
    credit: "1.25",
    color: "#1D4ED8",
    note: "علی وقت خالی‌اش را پایتون تدریس می‌کند و اعتبار زمان می‌گیرد.",
  },
  {
    id: 1,
    teacher: "سارا محمدی",
    learner: "رضا کریمی",
    skill: "طراحی پوستر و فتوشاپ",
    credit: "1.25",
    color: "#FF5C1B",
    note: "سارا پایتون را یاد می‌گیرد و در عوض فتوشاپ را به رضا آموزش می‌دهد.",
  },
  {
    id: 2,
    teacher: "رضا کریمی",
    learner: "علی رضایی",
    skill: "عکاسی پرتره در پردیس",
    credit: "1.25",
    color: "#059669",
    note: "حلقه بسته می‌شود؛ علی عکاسی می‌آموزد بدون آنکه پولی جابه‌جا شود.",
  },
];

const QUICK_PERSONAS = [
  { studentId: "40110001", name: "علی رضایی", skill: "پایتون", color: "#1D4ED8" },
  { studentId: "40110002", name: "سارا محمدی", skill: "فتوشاپ", color: "#FF5C1B" },
  { studentId: "40110003", name: "رضا کریمی", skill: "عکاسی", color: "#059669" },
  { studentId: "40110006", name: "نگار شریفی", skill: "UI/UX", color: "#7C3AED" },
];

export function LandingView({
  isLoggedIn,
  stats,
}: {
  isLoggedIn: boolean;
  stats: { users: number; skills: number; courses: number; cycles: number };
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [activeHop, setActiveHop] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function launchDemo(studentId: string, name: string) {
    setBusyId(studentId);
    const res = await fetch("/api/auth/demo-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId }),
    });
    setBusyId(null);
    if (!res.ok) {
      toast("ورود سریع دمو ناموفق بود", "error");
      return;
    }
    await qc.invalidateQueries();
    toast(`خوش آمدی ${name}! وارد داشبورد زرنگ شدی.`, "success");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="space-y-12 pb-10 pt-4">
      {/* HERO SECTION: Asymmetric Split with Oversized Typography + Interactive 3D WebGL */}
      <section className="grid items-center gap-8 lg:grid-cols-[1.12fr_0.88fr]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 24 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-surface px-3.5 py-1.5 text-xs font-bold shadow-[2.5px_2.5px_0_#111827]">
            <ZerangMascot size={24} />
            <span>بانک زمان و تبادل مهارت دانشجویی</span>
          </div>

          <h1 className="text-4xl font-black leading-[1.15] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            با وقتت مهارت بخر؛
            <span className="mt-1 block text-brand">زرنگ باش و چرخه بساز.</span>
          </h1>

          <p className="max-w-xl text-base leading-8 text-ink-soft sm:text-lg">
            در <strong className="text-ink">زرنگ</strong> پول جابه‌جا نمی‌شود. تو پایتون یاد
            می‌دهی، سارا فتوشاپ آموزش می‌دهد و رضا از تو عکاسی پرتره می‌آموزد؛ الگوریتم گراف ما
            حلقه‌های ۲ تا ۴ نفره می‌سازد و هر جلسه را مستقل تسویه می‌کند.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={isLoggedIn ? "/dashboard" : "/login"}
              className="brutal-btn inline-flex items-center gap-2 rounded-2xl bg-spark-bright px-6 py-3.5 text-sm font-extrabold text-white"
            >
              <span>{isLoggedIn ? "ورود به داشبورد من" : "شروع رایگان با شماره دانشجویی"}</span>
              <ArrowLeft size={17} />
            </Link>
            <Link
              href="/explore"
              className="brutal-btn inline-flex items-center gap-2 rounded-2xl bg-surface px-5 py-3.5 text-sm font-bold text-ink"
            >
              <Compass size={17} className="text-brand" />
              گشت‌وگذار در مهارت‌ها
            </Link>
          </div>

          {/* 1-Click Live Persona Launch */}
          <div className="pt-2">
            <p className="mb-2 text-xs font-bold text-ink-soft">
              امتحان فوری با یک کلیک (بدون نیاز به ثبت‌نام):
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PERSONAS.map((p) => (
                <button
                  key={p.studentId}
                  onClick={() => launchDemo(p.studentId, p.name)}
                  disabled={busyId !== null}
                  className="brutal-btn flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs font-bold text-ink disabled:opacity-60"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                  <span>{p.name}</span>
                  <span className="text-ink-soft">({p.skill})</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Interactive 3D WebGL Canvas Frame */}
        <div className="card relative overflow-hidden p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-line pb-2.5 text-xs">
            <span className="font-bold text-ink">موتور فضای سه‌بعدی چرخه‌های زرنگ</span>
            <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 text-[11px] font-bold text-emerald-ink">
              زنده · WebGL 3D
            </span>
          </div>
          <ZerangScene3D className="mt-1" />
        </div>
      </section>

      {/* LIVE NUMBERS BAR (Swiss Precision Strip) */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricBlock value={`${stats.skills}+`} label="مهارت استاندارد با مترادف دوزبانه" />
        <MetricBlock value={`${stats.courses}+`} label="مینی‌دوره ۳۰ و ۶۰ دقیقه‌ای آماده" />
        <MetricBlock value={`${stats.users}`} label="دانشجوی فعال در چرخه‌های نمونه" />
        <MetricBlock value="-1.0" label="سقف اعتبار شروع برای دانشجویان جدید" ltr />
      </section>

      {/* ASYMMETRIC BENTO GRID WITH 3D TILT PERSPECTIVE CARDS */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Interactive 3-Hop Cycle Simulator Bento (7 cols) */}
        <div className="lg:col-span-7">
          <TiltCard3D>
            <div className="card flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-black text-ink">چطور یک حلقه ۳ نفره قفل را می‌شکند؟</h2>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border-[1.5px] border-ink bg-brand-soft text-brand">
                    <RefreshCw size={17} />
                  </span>
                </div>
                <p className="mt-2 text-sm leading-7 text-ink-soft">
                  اگر تو عکاسی می‌خواهی اما عکاس به مهارت تو نیاز ندارد، زرنگ یک نفر سوم را وارد
                  حلقه می‌کند تا نیاز هر سه نفر برآورده شود.
                </p>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                  {DEMO_HOPS.map((hop) => (
                    <button
                      key={hop.id}
                      type="button"
                      onClick={() => setActiveHop(hop.id)}
                      className={`rounded-xl border-[1.5px] p-3 text-start transition ${
                        activeHop === hop.id
                          ? "border-ink bg-brand text-white shadow-[3px_3px_0_#111827]"
                          : "border-line bg-surface-muted/60 text-ink hover:border-ink"
                      }`}
                    >
                      <p className="text-[11px] font-bold opacity-85">
                        {hop.teacher.split(" ")[0]} ← {hop.learner.split(" ")[0]}
                      </p>
                      <p className="mt-1 text-xs font-extrabold">{hop.skill}</p>
                      <p className="tabular mt-1.5 text-[11px] opacity-90">{hop.credit} اعتبار</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-xl border-[1.5px] border-ink/20 bg-surface-muted/65 p-3.5 text-xs leading-6 text-ink">
                <strong className="text-brand">گام {activeHop + 1}: </strong>
                {DEMO_HOPS[activeHop].note}
              </div>
            </div>
          </TiltCard3D>
        </div>

        {/* Tall Cobalt Anchor Bento (5 cols) */}
        <div className="lg:col-span-5">
          <TiltCard3D>
            <div className="card flex h-full flex-col justify-between bg-brand p-6 text-white">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-white/40 bg-white/15 px-3 py-1 text-xs font-bold">
                    ضمانت ضدباگ Escrow
                  </span>
                  <ShieldCheck size={22} />
                </div>
                <h2 className="mt-4 text-2xl font-black leading-snug">
                  حتی اگر یک نفر بدقولی کند، اعتبار بقیه نمی‌سوزد.
                </h2>
                <p className="mt-3 text-sm leading-7 text-white/85">
                  تسویه در زرنگ در سطح هر جلسه مستقل است. هر کسی که تدریس خود را انجام داده باشد
                  اعتبارش را می‌گیرد و امانت جلسات انجام‌نشده خودکار به صاحبانش برمی‌گردد.
                </p>
              </div>
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/15 p-3 text-xs">
                <KeyRound size={18} className="shrink-0" />
                <span>شروع هر جلسه با کد تایید ۶ رقمی OTP و آزادسازی خودکار ۷۲ ساعته</span>
              </div>
            </div>
          </TiltCard3D>
        </div>

        {/* Bottom 3 Tactile Bento Cards (4 cols each) */}
        <div className="lg:col-span-4">
          <TiltCard3D>
            <div className="card h-full bg-spark-soft/65 p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-ink bg-spark-bright text-white">
                <Clock size={18} />
              </div>
              <h3 className="mt-3 text-base font-black text-ink">
                شروع با اعتبار منفی <span dir="ltr" className="inline-block">-1.0</span>
              </h3>
              <p className="mt-1.5 text-xs leading-6 text-ink-soft">
                دانشجوی تازه‌وارد برای اولین یادگیری معطل نمی‌ماند؛ با سقف شروع از همان روز اول
                مهارت می‌آموزد و بعد با تدریس جبران می‌کند.
              </p>
            </div>
          </TiltCard3D>
        </div>

        <div className="lg:col-span-4">
          <TiltCard3D>
            <div className="card h-full p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-ink bg-amber-soft text-amber-ink">
                <Sparkles size={18} />
              </div>
              <h3 className="mt-3 text-base font-black text-ink">تاکسونومی هوشمند دوزبانه</h3>
              <p className="mt-1.5 text-xs leading-6 text-ink-soft">
                جستجوی «Photoshop»، «ادیت عکس» یا «فتوشاپ» همه به یک مهارت استاندارد متصل می‌شوند تا
                هیچ فرصتی به‌خاطر تفاوت املا از دست نرود.
              </p>
            </div>
          </TiltCard3D>
        </div>

        <div className="lg:col-span-4">
          <TiltCard3D>
            <div className="card h-full p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-ink bg-emerald-soft text-emerald-ink">
                <QrCode size={18} />
              </div>
              <h3 className="mt-3 text-base font-black text-ink">پاسپورت مهارت با کد QR</h3>
              <p className="mt-1.5 text-xs leading-6 text-ink-soft">
                ساعات تدریس تاییدشده، نشان‌ها و امتیاز اعتماد ضدتقلب (فقط از همتایان متمایز) در یک
                پاسپورت قابل اشتراک و چاپ جمع می‌شوند.
              </p>
            </div>
          </TiltCard3D>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="card flex flex-wrap items-center justify-between gap-4 bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <ZerangMascot size={54} />
          <div>
            <h2 className="text-xl font-black text-ink">آماده‌ای اولین چرخه‌ات را بسازی؟</h2>
            <p className="mt-1 text-sm text-ink-soft">
              وارد شو، یک مهارت برای تدریس انتخاب کن و ببین گراف زرنگ چه حلقه‌هایی برایت می‌چیند.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href={isLoggedIn ? "/dashboard" : "/login"}
            className="brutal-btn inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white"
          >
            <CheckCircle2 size={16} />
            {isLoggedIn ? "رفتن به داشبورد" : "ورود و شروع دمو"}
          </Link>
        </div>
      </section>
    </div>
  );
}

function MetricBlock({
  value,
  label,
  ltr,
}: {
  value: string;
  label: string;
  ltr?: boolean;
}) {
  return (
    <div className="card px-4 py-3.5">
      <p
        dir={ltr ? "ltr" : undefined}
        className="tabular inline-block text-2xl font-black text-brand sm:text-3xl"
      >
        {value}
      </p>
      <p className="mt-1 text-xs font-medium text-ink-soft">{label}</p>
    </div>
  );
}
