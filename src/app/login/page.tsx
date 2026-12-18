"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, Sparkles, Clock, ArrowRight } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { ZerangMascot } from "@/components/brand/zerang-mascot";

const QUICK_ACCOUNTS = [
  { studentId: "40110001", name: "علی رضایی", skill: "پایتون", color: "#1D4ED8" },
  { studentId: "40110002", name: "سارا محمدی", skill: "فتوشاپ", color: "#FF5C1B" },
  { studentId: "40110003", name: "رضا کریمی", skill: "عکاسی", color: "#059669" },
  { studentId: "40110004", name: "مریم حسینی", skill: "آیلتس", color: "#D97706" },
];

export default function LoginPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    studentId: "40110001",
    password: "123456",
    name: "",
    major: "",
    entryYear: 1401,
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setPending(false);
    if (!res.ok) {
      setError(data.error ?? "خطا در احراز هویت");
      return;
    }
    await qc.invalidateQueries();
    toast(mode === "login" ? "خوش آمدی!" : "حساب شما ساخته شد (+۵۰ XP)", "success");
    router.push("/dashboard");
    router.refresh();
  }

  async function quickLogin(studentId: string, name: string) {
    setPending(true);
    const res = await fetch("/api/auth/demo-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId }),
    });
    setPending(false);
    if (!res.ok) {
      toast("ورود سریع ناموفق بود.", "error");
      return;
    }
    await qc.invalidateQueries();
    toast(`وارد حساب ${name} شدی`, "success");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto grid min-h-[88vh] max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2">
      <motion.section
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft hover:text-brand"
        >
          <ArrowRight size={14} />
          بازگشت به صفحه اصلی زرنگ
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <ZerangMascot size={58} />
          <div>
            <h1 className="text-4xl font-black tracking-tight text-ink">زرنگ</h1>
            <p className="text-xs font-bold tracking-widest text-spark">ZERANG TIME-BANK</p>
          </div>
        </div>

        <p className="mt-4 max-w-md text-base leading-8 text-ink-soft">
          زمان تدریس بده، اعتبار زمان بگیر و در چرخه‌های ۲ تا ۴ نفره هر مهارتی را بدون پول یاد
          بگیر.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <FeaturePill icon={Clock} title="بانک زمان" desc="سقف شروع ۱.۰- ساعت" />
          <FeaturePill icon={ShieldCheck} title="Escrow اتمیک" desc="تسویه مستقل هر یال" />
          <FeaturePill icon={Sparkles} title="ضد تقلب" desc="اعتماد همتای متمایز" />
        </div>

        <div className="mt-7">
          <p className="mb-2 text-xs font-bold text-ink-soft">ورود ۱ کلیکی به حساب‌های آماده دمو:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_ACCOUNTS.map((a) => (
              <button
                key={a.studentId}
                type="button"
                disabled={pending}
                onClick={() => quickLogin(a.studentId, a.name)}
                className="brutal-btn flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs font-bold text-ink disabled:opacity-60"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} />
                <span>{a.name}</span>
                <span className="text-ink-soft">({a.skill})</span>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.05 }}
        className="card space-y-4 p-6 md:p-7"
      >
        <div className="flex gap-1 rounded-xl bg-surface-muted p-1 text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === "login" ? "bg-surface text-brand shadow-xs" : "text-ink-soft"
            }`}
          >
            ورود دانشجو
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 rounded-lg py-2 transition ${
              mode === "register" ? "bg-surface text-brand shadow-xs" : "text-ink-soft"
            }`}
          >
            ثبت‌نام جدید
          </button>
        </div>

        <Field label="شماره دانشجویی (۸ تا ۱۰ رقم)">
          <input
            className="input-editorial tabular"
            inputMode="numeric"
            placeholder="مثلاً 40110001"
            value={form.studentId}
            onChange={(e) => set("studentId", e.target.value)}
            required
          />
        </Field>
        <Field label="رمز عبور">
          <input
            className="input-editorial"
            type="password"
            placeholder="حداقل ۶ کاراکتر"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            required
          />
        </Field>

        {mode === "register" && (
          <>
            <Field label="نام و نام خانوادگی">
              <input
                className="input-editorial"
                placeholder="مثلاً کیانوش محمدی"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="رشته تحصیلی">
                <input
                  className="input-editorial"
                  placeholder="مثلاً مهندسی برق"
                  value={form.major}
                  onChange={(e) => set("major", e.target.value)}
                  required
                />
              </Field>
              <Field label="سال ورودی">
                <input
                  className="input-editorial tabular"
                  type="number"
                  min={1390}
                  max={1410}
                  value={form.entryYear}
                  onChange={(e) => set("entryYear", Number(e.target.value))}
                  required
                />
              </Field>
            </div>
          </>
        )}

        {error && (
          <p className="rounded-xl border border-rose/30 bg-rose-soft px-3 py-2 text-xs font-medium text-rose-ink">
            {error}
          </p>
        )}

        <button
          disabled={pending}
          className="brutal-btn flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
        >
          <span>
            {pending
              ? "در حال بررسی…"
              : mode === "login"
                ? "ورود به زرنگ"
                : "ساخت حساب و دریافت ۵۰ XP"}
          </span>
          <ArrowLeft size={16} />
        </button>

        <p className="text-center text-[11px] text-ink-soft">
          حساب‌های نمونه ۴۰۱۱۰۰۰۱ تا ۴۰۱۱۰۰۰۶ با رمز ۱۲۳۴۵۶ فعال‌اند.
        </p>
      </motion.form>
    </main>
  );
}

function FeaturePill({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="card px-3 py-2.5">
      <Icon size={15} className="text-brand" />
      <p className="mt-1.5 text-xs font-bold text-ink">{title}</p>
      <p className="text-[11px] text-ink-soft">{desc}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-xs font-bold">
      <span className="text-ink-soft">{label}</span>
      {children}
    </label>
  );
}
