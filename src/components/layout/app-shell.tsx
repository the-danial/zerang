"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Compass,
  LayoutDashboard,
  MessageCircle,
  UserRound,
  Wallet,
  ChevronUp,
  Sun,
  Moon,
  LogOut,
  Activity,
  Users,
  Clock,
  ShieldCheck,
  Home,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { ZerangMascot } from "@/components/brand/zerang-mascot";

const NAV = [
  { href: "/dashboard", label: "داشبورد", icon: LayoutDashboard },
  { href: "/explore", label: "اکسپلور", icon: Compass },
  { href: "/chat", label: "چت زنجیره", icon: MessageCircle },
  { href: "/wallet", label: "کیف پول", icon: Wallet },
  { href: "/profile", label: "پروفایل", icon: UserRound },
];

const DEMOS = [
  { studentId: "40110001", name: "علی رضایی", role: "پایتون / وب", color: "#1D4ED8" },
  { studentId: "40110002", name: "سارا محمدی", role: "فتوشاپ / پوستر", color: "#FF5C1B" },
  { studentId: "40110003", name: "رضا کریمی", role: "عکاسی / بلندر", color: "#059669" },
  { studentId: "40110004", name: "مریم حسینی", role: "آیلتس / رزومه", color: "#D97706" },
  { studentId: "40110005", name: "امیر نادری", role: "اکسل / فن بیان", color: "#4338CA" },
  { studentId: "40110006", name: "نگار شریفی", role: "UI/UX / گیتار", color: "#7C3AED" },
];

type Me = {
  user: { id: string; name: string; studentId: string; avatarColor: string; level: number } | null;
  balances?: { available: number; escrow: number };
};

type Health = {
  totalUsers: number;
  totalSkills: number;
  potentialCyclesCount: number;
  cyclesByStatus: { active: number; proposed: number; completed: number; degraded: number };
  sessionsByStatus: { scheduled: number; checkedIn: number; completed: number; cancelled: number };
  totalEscrowLocked: number;
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isLanding = path === "/";
  const isLogin = path === "/login";
  const showSidebar = !isLanding && !isLogin;

  return (
    <div className="min-h-screen">
      {!isLogin && <TopBar showSidebar={showSidebar} isLanding={isLanding} />}
      <div className={cn(showSidebar && "md:ps-52")}>
        <div
          className={cn(
            "mx-auto w-full",
            isLanding ? "max-w-7xl px-4 pb-20 pt-4 md:px-8" : "max-w-6xl",
            !isLanding && !isLogin && "px-4 pb-28 pt-6 md:px-8 md:pb-16"
          )}
        >
          <motion.main
            key={path}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {children}
          </motion.main>
        </div>
      </div>
      {showSidebar && <SideNav path={path} />}
      {showSidebar && <BottomNav path={path} />}
      <DemoSwitcher />
    </div>
  );
}

function TopBar({ showSidebar, isLanding }: { showSidebar: boolean; isLanding: boolean }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("zerang_theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("zerang_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  }

  const { data } = useQuery<Me>({
    queryKey: ["me"],
    queryFn: async () => (await fetch("/api/auth/me")).json(),
  });

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    qc.clear();
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className={cn(
        "glass sticky top-0 z-30 border-b-[1.5px] border-ink/15",
        showSidebar && "md:ps-52"
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-16 items-center justify-between px-4 md:px-8",
          isLanding ? "max-w-7xl" : "max-w-6xl"
        )}
      >
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <ZerangMascot size={36} />
            <div className="leading-none">
              <span className="block text-lg font-extrabold tracking-tight text-ink">زرنگ</span>
              <span className="block text-[10px] font-bold tracking-wider text-spark">ZERANG</span>
            </div>
          </Link>

          {isLanding && (
            <nav className="hidden items-center gap-1 md:flex">
              <Link
                href="/explore"
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-surface-muted hover:text-ink"
              >
                بازار مهارت‌ها
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-surface-muted hover:text-ink"
              >
                داشبورد زنجیره
              </Link>
              <Link
                href="/wallet"
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-surface-muted hover:text-ink"
              >
                کیف زمان
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          {data?.user && data.balances && (
            <Link
              href="/wallet"
              className="hidden items-center gap-1.5 rounded-full border-[1.5px] border-ink/80 bg-amber-soft px-3 py-1 text-xs font-bold text-ink shadow-[2px_2px_0_#111827] transition hover:-translate-y-0.5 sm:flex"
              title="کیف پول اعتبار زمان"
            >
              <Clock size={13} className="text-amber-ink" />
              <span className="tabular">{data.balances.available.toFixed(2)}</span>
              <span>ساعت</span>
            </Link>
          )}

          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border-[1.5px] border-ink/20 bg-surface text-ink-soft transition hover:border-ink hover:text-ink"
            title={dark ? "حالت روشن" : "حالت تیره"}
            aria-label="تغییر تم"
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {data?.user ? (
            <div className="flex items-center gap-2 rounded-xl border-[1.5px] border-ink/20 bg-surface py-1 pe-2 ps-3 text-xs">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ background: data.user.avatarColor }}
              />
              <Link href="/dashboard" className="font-bold text-ink hover:text-brand">
                {data.user.name}
              </Link>
              <span className="tabular hidden text-ink-soft sm:inline">{data.user.studentId}</span>
              <button
                onClick={logout}
                className="ms-1 rounded-lg p-1 text-ink-soft hover:bg-rose-soft hover:text-rose-ink"
                title="خروج از حساب"
                aria-label="خروج"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="brutal-btn rounded-xl bg-spark-bright px-4 py-2 text-xs font-bold text-white"
            >
              ورود دانشجو
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function SideNav({ path }: { path: string }) {
  return (
    <aside className="fixed inset-y-0 start-0 z-20 hidden w-52 flex-col gap-1.5 border-e-[1.5px] border-ink/15 bg-surface px-3.5 py-6 pt-20 md:flex">
      {NAV.map((item) => {
        const active = path.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition",
              active
                ? "text-white"
                : "text-ink-soft hover:bg-surface-muted hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId="sidenav-pill"
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="absolute inset-0 -z-10 rounded-xl border-[1.5px] border-ink bg-brand shadow-[2.5px_2.5px_0_#111827]"
              />
            )}
            <Icon size={16} />
            {item.label}
          </Link>
        );
      })}
      <div className="mt-auto border-t border-line pt-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-ink-soft hover:bg-surface-muted hover:text-ink"
        >
          <Home size={14} />
          صفحه معرفی زرنگ
        </Link>
      </div>
    </aside>
  );
}

function BottomNav({ path }: { path: string }) {
  return (
    <nav className="glass fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl px-2 py-2 shadow-lg md:hidden">
      {NAV.map((item) => {
        const active = path.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition",
              active ? "bg-brand text-white" : "text-ink-soft"
            )}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function DemoSwitcher() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"personas" | "inspector">("personas");
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const me = useQuery<Me>({
    queryKey: ["me"],
    queryFn: async () => (await fetch("/api/auth/me")).json(),
  });

  const health = useQuery<Health>({
    queryKey: ["inspector-health"],
    queryFn: async () => (await fetch("/api/inspector/health")).json(),
    enabled: open && tab === "inspector",
  });

  async function switchTo(studentId: string, name: string) {
    setBusy(studentId);
    const res = await fetch("/api/auth/demo-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId }),
    });
    setBusy(null);
    if (!res.ok) {
      toast("تغییر دانشجو ناموفق بود.", "error");
      return;
    }
    setOpen(false);
    await qc.invalidateQueries();
    toast(`حساب به «${name}» تغییر یافت`, "success");
    if (window.location.pathname === "/login" || window.location.pathname === "/") {
      router.push("/dashboard");
    }
    router.refresh();
  }

  return (
    <div className="no-print fixed bottom-20 end-3 z-40 md:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="card mb-2 w-72 p-2.5 shadow-2xl"
          >
            <div className="mb-2 flex gap-1 rounded-xl bg-surface-muted p-1 text-[11px] font-bold">
              <button
                onClick={() => setTab("personas")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 transition",
                  tab === "personas" ? "bg-surface text-brand shadow-xs" : "text-ink-soft"
                )}
              >
                <Users size={12} />
                تغییر دانشجو
              </button>
              <button
                onClick={() => setTab("inspector")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 transition",
                  tab === "inspector" ? "bg-surface text-brand shadow-xs" : "text-ink-soft"
                )}
              >
                <Activity size={12} />
                سلامت شبکه
              </button>
            </div>

            {tab === "personas" ? (
              <div className="space-y-0.5">
                {DEMOS.map((d) => {
                  const isCurrent = me.data?.user?.studentId === d.studentId;
                  return (
                    <button
                      key={d.studentId}
                      onClick={() => switchTo(d.studentId, d.name)}
                      disabled={busy !== null}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-xs transition hover:bg-surface-muted disabled:opacity-60",
                        isCurrent && "bg-brand-soft ring-1 ring-brand/40"
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: d.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-ink">{d.name}</p>
                        <p className="truncate text-[10px] text-ink-soft">{d.role}</p>
                      </div>
                      <span className="tabular text-[10px] text-ink-soft">{d.studentId}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2 p-1 text-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-brand">
                  <ShieldCheck size={14} />
                  بازرس سلامت و ضدتقلب زرنگ
                </div>
                {health.data ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <MiniStat label="زنجیره قابل کشف" value={health.data.potentialCyclesCount} />
                    <MiniStat label="زنجیره فعال" value={health.data.cyclesByStatus.active} />
                    <MiniStat label="امانت کل (ساعت)" value={health.data.totalEscrowLocked} />
                    <MiniStat label="جلسه تسویه‌شده" value={health.data.sessionsByStatus.completed} />
                    <MiniStat label="چک‌این شده" value={health.data.sessionsByStatus.checkedIn} />
                    <MiniStat label="زنجیره ناقص" value={health.data.cyclesByStatus.degraded} />
                  </div>
                ) : (
                  <div className="h-20 animate-pulse rounded-xl bg-surface-muted" />
                )}
                <p className="text-[10px] leading-4 text-ink-soft">
                  برای تست سناریوی بدقولی، از داشبورد روی «تست بدقولی» کلیک کنید.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((v) => !v)}
        className="brutal-btn flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-xs font-bold text-ink"
      >
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ background: me.data?.user?.avatarColor ?? "#FF5C1B" }}
        />
        <span>حالت دمو: تغییر دانشجو</span>
        <ChevronUp size={14} className={cn("transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/70 px-2.5 py-1.5">
      <p className="text-[10px] text-ink-soft">{label}</p>
      <p className="tabular text-sm font-bold text-ink">{value}</p>
    </div>
  );
}
