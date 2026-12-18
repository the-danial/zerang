import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCredits(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}`;
}

export function tierLabel(tier: number): string {
  if (tier >= 3) return "پیشرفته";
  if (tier === 2) return "تخصصی";
  return "عمومی";
}

export function tierMultiplier(tier: number): number {
  if (tier >= 3) return 1.5;
  if (tier === 2) return 1.25;
  return 1.0;
}

export const LEVELS = [
  { level: 1, name: "نوآموز", xp: 0 },
  { level: 2, name: "همیار", xp: 200 },
  { level: 3, name: "مربی فعال", xp: 500 },
  { level: 4, name: "استاد چرخه", xp: 1000 },
  { level: 5, name: "معمار دانش", xp: 2000 },
] as const;

export type LevelInfo = (typeof LEVELS)[number];

export function levelFromXp(xp: number) {
  let current: LevelInfo = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.xp) current = lvl;
  }
  const next = LEVELS.find((l) => l.xp > xp) ?? null;
  const span = next ? next.xp - current.xp : 1;
  const progress = next ? Math.min(1, Math.max(0, (xp - current.xp) / span)) : 1;
  return { current, next, progress };
}

export const BADGE_CATALOG: Record<
  string,
  { title: string; description: string; icon: string }
> = {
  FIRST_LOOP: {
    title: "اولین حلقه",
    description: "اولین زنجیره تبادل را کامل کردید.",
    icon: "RefreshCw",
  },
  FIRST_TEACH: {
    title: "آغازگر",
    description: "اولین جلسه تدریس را به پایان رساندید.",
    icon: "Sparkles",
  },
  CYCLE_PRO: {
    title: "چرخه‌ساز حرفه‌ای",
    description: "سه زنجیره موفق را تکمیل کردید.",
    icon: "Award",
  },
  FIVE_STAR: {
    title: "مربی ۵ ستاره",
    description: "میانگین امتیاز ۴.۸ یا بالاتر از همتایان متمایز.",
    icon: "Star",
  },
  MULTI_SKILL: {
    title: "چندمهارته",
    description: "بیش از یک مهارت فعال برای آموزش دارید.",
    icon: "Layers",
  },
  PUNCTUAL: {
    title: "خوش‌قول",
    description: "پنج چک‌این بی‌نقص پشت سر هم.",
    icon: "ShieldCheck",
  },
};

export const CAMPUS_SPOTS = [
  "کتابخانه مرکزی",
  "کافه دانشکده",
  "سالن مطالعه",
  "حیاط کتابخانه مرکزی",
  "لینک آنلاین",
] as const;

export const CATEGORIES = [
  "برنامه‌نویسی",
  "طراحی و گرافیک",
  "زبان‌های خارجی",
  "موسیقی و هنر",
  "مهارت‌های نرم",
  "دروس دانشگاهی",
] as const;

export const MODE_FA: Record<string, string> = {
  CAMPUS: "حضوری در پردیس",
  ONLINE: "آنلاین",
  BOTH: "حضوری و آنلاین",
};

export const PROFICIENCY_FA: Record<string, string> = {
  BEGINNER: "مقدماتی",
  INTERMEDIATE: "متوسط",
  ADVANCED: "تخصصی",
};

export function formatFaDateTime(iso: string | Date): string {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return String(iso);
  }
}
