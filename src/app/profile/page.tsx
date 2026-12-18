"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Award,
  BookOpen,
  Check,
  Clock,
  Copy,
  Edit3,
  Plus,
  Printer,
  ShieldCheck,
  Star,
  Trash2,
  ArrowRight,
} from "lucide-react";
import {
  BADGE_CATALOG,
  MODE_FA,
  PROFICIENCY_FA,
  tierLabel,
  tierMultiplier,
} from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { CelebrationModal, fireConfetti } from "@/components/gamification/celebration";

const DAYS = [
  ["sat", "شنبه"],
  ["sun", "یکشنبه"],
  ["mon", "دوشنبه"],
  ["tue", "سه‌شنبه"],
  ["wed", "چهارشنبه"],
  ["thu", "پنجشنبه"],
  ["fri", "جمعه"],
] as const;

const SLOTS = ["morning", "noon", "afternoon", "evening"] as const;
const SLOT_FA: Record<string, string> = {
  morning: "صبح",
  noon: "ظهر",
  afternoon: "عصر",
  evening: "شب",
};

type CatalogSkill = { id: string; titleFa: string; category: string; baseTier: number };
type UserSkill = {
  id: string;
  type: string;
  proficiency: string;
  mode: string;
  isActive: boolean;
  skill: CatalogSkill;
};
type Course = {
  id: string;
  title: string;
  description: string | null;
  durationUnits: number;
  syllabusJson: string;
  prerequisites: string | null;
  isActive: boolean;
  skill: CatalogSkill;
};
type Me = {
  user: {
    id: string;
    name: string;
    major: string;
    entryYear: number;
    studentId: string;
    bio: string | null;
    avatarColor: string;
    trustScore: number;
    xp: number;
    level: number;
    availabilityJson: string;
    taughtHours: number;
    completedSessionsCount: number;
  } | null;
  badges: { badgeCode: string }[];
};

type PublicPassport = {
  passport: {
    id: string;
    studentId: string;
    name: string;
    major: string;
    entryYear: number;
    bio: string | null;
    avatarColor: string;
    trustScore: number;
    xp: number;
    level: number;
    streakWeeks: number;
    taughtHours: number;
    completedSessionsCount: number;
    badges: { badgeCode: string }[];
    skills: UserSkill[];
    courses: Course[];
    reviews: {
      id: string;
      rating: number;
      comment: string | null;
      reviewer: { name: string; major: string };
    }[];
  };
};

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="card h-48 animate-pulse" />}>
      <ProfileInner />
    </Suspense>
  );
}

function ProfileInner() {
  const searchParams = useSearchParams();
  const studentQuery = searchParams.get("student");
  const qc = useQueryClient();
  const { toast } = useToast();

  const me = useQuery<Me>({
    queryKey: ["me"],
    queryFn: () => fetch("/api/auth/me").then((r) => r.json()),
  });

  const isViewingOther = Boolean(
    studentQuery && (!me.data?.user || studentQuery !== me.data.user.studentId)
  );

  const publicPassport = useQuery<PublicPassport>({
    queryKey: ["passport", studentQuery],
    queryFn: () => fetch(`/api/users/${studentQuery}`).then((r) => r.json()),
    enabled: Boolean(studentQuery && isViewingOther),
  });

  const skills = useQuery<{
    skills: UserSkill[];
    catalog: CatalogSkill[];
    bio: string | null;
    tier3Unlocked: boolean;
    completedCount: number;
  }>({
    queryKey: ["my-skills"],
    queryFn: () => fetch("/api/profile/skills").then((r) => r.json()),
    enabled: Boolean(me.data?.user && !isViewingOther),
  });

  const courses = useQuery<{ courses: Course[] }>({
    queryKey: ["my-courses"],
    queryFn: () => fetch("/api/profile/courses").then((r) => r.json()),
    enabled: Boolean(me.data?.user && !isViewingOther),
  });

  const [bio, setBio] = useState("");
  const [bioInit, setBioInit] = useState(false);
  const [skillId, setSkillId] = useState("");
  const [kind, setKind] = useState<"OFFER" | "WANT">("OFFER");
  const [proficiency, setProficiency] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">("INTERMEDIATE");
  const [mode, setMode] = useState<"BOTH" | "CAMPUS" | "ONLINE">("BOTH");
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [course, setCourse] = useState({
    skillId: "",
    title: "",
    description: "",
    prerequisites: "",
    durationUnits: 1 as 0.5 | 1,
    syllabus: "آشنایی با مفاهیم پایه\nتمرین عملی روی پروژه\nجمع‌بندی و نقشه ادامه",
  });
  const [celebrateBadge, setCelebrateBadge] = useState<string | null>(null);

  useEffect(() => {
    if (me.data?.user && !bioInit) {
      setBio(me.data.user.bio ?? "");
      setBioInit(true);
    }
  }, [me.data?.user, bioInit]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-skills"] });
    qc.invalidateQueries({ queryKey: ["my-courses"] });
    qc.invalidateQueries({ queryKey: ["me"] });
  };

  const addSkill = useMutation({
    mutationFn: () =>
      fetch("/api/profile/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId, type: kind, proficiency, mode }),
      }).then(async (r) => ({ ok: r.ok, body: await r.json() })),
    onSuccess: (res) => {
      if (!res.ok) {
        toast(res.body.error ?? "ثبت مهارت ناموفق بود", "error");
        return;
      }
      toast("مهارت به پروفایل اضافه شد", "success");
      setSkillId("");
      if (res.body.unlockedBadge) {
        fireConfetti();
        setCelebrateBadge(res.body.unlockedBadge);
      }
      refresh();
    },
  });

  if (isViewingOther) {
    if (publicPassport.isLoading) return <div className="card h-56 animate-pulse" />;
    const p = publicPassport.data?.passport;
    if (!p) {
      return (
        <div className="card p-8 text-center text-sm text-ink-soft">
          پاسپورت دانشجویی با این شماره پیدا نشد.
        </div>
      );
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return (
      <div className="space-y-6">
        <Link href="/explore" className="inline-flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-brand">
          <ArrowRight size={14} />
          بازگشت به اکسپلور
        </Link>
        <PassportCard
          user={p}
          badges={p.badges}
          offeredSkills={p.skills.filter((s) => s.type === "OFFER")}
          origin={origin}
        />
        {p.courses.length > 0 && (
          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink">مینی‌دوره‌های فعال {p.name}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {p.courses.map((c) => (
                <div key={c.id} className="rounded-xl border border-line bg-surface-muted/45 p-3.5 text-xs">
                  <p className="font-bold text-ink">
                    {c.title} · <span className="text-brand">{c.skill.titleFa}</span>
                  </p>
                  {c.description && <p className="mt-1 text-ink-soft">{c.description}</p>}
                  <p className="mt-1.5 text-ink-soft">
                    سرفصل: {safeJsonArr(c.syllabusJson).join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
        {p.reviews.length > 0 && (
          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink">نظرات همتایان تاییدشده</h2>
            <div className="mt-3 space-y-2">
              {p.reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-line p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{r.reviewer.name} ({r.reviewer.major})</span>
                    <span className="tabular font-bold text-amber-ink">★ {r.rating}</span>
                  </div>
                  {r.comment && <p className="mt-1 text-ink-soft">{r.comment}</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (me.isLoading) return <div className="card h-56 animate-pulse" />;
  if (!me.data?.user) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-ink-soft">برای مدیریت پروفایل و دوره‌ها وارد شوید.</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-brand px-4 py-2 text-xs font-medium text-white">
          ورود
        </Link>
      </div>
    );
  }

  const user = me.data.user;
  let grid: Record<string, string[]> = {};
  try {
    grid = JSON.parse(user.availabilityJson || "{}");
  } catch {
    grid = {};
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const allSkills = skills.data?.skills ?? [];
  const offered = allSkills.filter((s) => s.type === "OFFER");
  const wanted = allSkills.filter((s) => s.type === "WANT");

  async function saveCourse() {
    const syllabus = course.syllabus
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const endpoint = "/api/profile/courses";
    const method = editingCourseId ? "PATCH" : "POST";
    const res = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editingCourseId ? { id: editingCourseId } : {}),
        skillId: course.skillId,
        title: course.title,
        description: course.description || undefined,
        prerequisites: course.prerequisites || undefined,
        durationUnits: course.durationUnits,
        syllabus,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error ?? "ذخیره دوره ناموفق بود", "error");
      return;
    }
    toast(editingCourseId ? "مینی‌دوره به‌روزرسانی شد" : "مینی‌دوره ساخته شد", "success");
    setEditingCourseId(null);
    setCourse({
      skillId: "",
      title: "",
      description: "",
      prerequisites: "",
      durationUnits: 1,
      syllabus: "آشنایی با مفاهیم پایه\nتمرین عملی روی پروژه\nجمع‌بندی و نقشه ادامه",
    });
    refresh();
  }

  return (
    <div className="space-y-6">
      {/* Verified Skill Passport */}
      <PassportCard
        user={user}
        badges={me.data.badges}
        offeredSkills={offered}
        origin={origin}
      />

      {/* Bio Editor */}
      <section className="no-print card space-y-3 p-5">
        <h2 className="text-sm font-bold text-ink">معرفی کوتاه (Bio)</h2>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="input-editorial min-h-20"
          placeholder="درباره تجربه آموزشی و علایق یادگیری‌تان بنویسید..."
        />
        <button
          onClick={async () => {
            const res = await fetch("/api/profile/skills", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: "profile", bio }),
            });
            if (res.ok) {
              toast("معرفی پروفایل ذخیره شد", "success");
              refresh();
            }
          }}
          className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
        >
          ذخیره معرفی
        </button>
      </section>

      {/* Skills OFFER & WANT CRUD */}
      <section className="no-print card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink">مدیریت مهارت‌های آموزش (OFFER) و یادگیری (WANT)</h2>
            <p className="text-[11px] text-ink-soft">
              وضعیت سطح ۳ (پیشرفته ×۱.۵):{" "}
              {skills.data?.tier3Unlocked ? (
                <span className="font-semibold text-emerald-ink">فعال‌شده</span>
              ) : (
                <span>
                  نیازمند ۳ جلسه تدریس موفق (فعلی: {skills.data?.completedCount ?? 0}) و اعتماد ۴.۵+
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          <select
            className="input-editorial"
            value={skillId}
            onChange={(e) => setSkillId(e.target.value)}
          >
            <option value="">انتخاب مهارت از تاکسونومی...</option>
            {(skills.data?.catalog ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.titleFa} ({s.category} · Tier {s.baseTier})
              </option>
            ))}
          </select>

          <select
            className="input-editorial"
            value={kind}
            onChange={(e) => setKind(e.target.value as "OFFER" | "WANT")}
          >
            <option value="OFFER">آموزش می‌دهم (OFFER)</option>
            <option value="WANT">می‌خواهم یاد بگیرم (WANT)</option>
          </select>

          <select
            className="input-editorial"
            value={proficiency}
            onChange={(e) =>
              setProficiency(e.target.value as "BEGINNER" | "INTERMEDIATE" | "ADVANCED")
            }
          >
            <option value="BEGINNER">تسلط: مقدماتی</option>
            <option value="INTERMEDIATE">تسلط: متوسط</option>
            <option value="ADVANCED">تسلط: تخصصی</option>
          </select>

          <select
            className="input-editorial"
            value={mode}
            onChange={(e) => setMode(e.target.value as "BOTH" | "CAMPUS" | "ONLINE")}
          >
            <option value="BOTH">حضوری و آنلاین</option>
            <option value="CAMPUS">حضوری در پردیس</option>
            <option value="ONLINE">آنلاین</option>
          </select>

          <button
            disabled={!skillId || addSkill.isPending}
            onClick={() => addSkill.mutate()}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
          >
            <Plus size={14} />
            ثبت
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold text-ink-soft">مهارت‌هایی که آموزش می‌دهم</p>
            <ul className="space-y-2">
              {offered.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/40 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {s.skill.titleFa}{" "}
                      <span className="text-amber-ink">(×{tierMultiplier(s.skill.baseTier)})</span>
                    </p>
                    <p className="text-[11px] text-ink-soft">
                      {PROFICIENCY_FA[s.proficiency]} · {MODE_FA[s.mode]}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await fetch("/api/profile/skills", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: s.id, isActive: !s.isActive }),
                        });
                        toast(s.isActive ? "مهارت موقتاً غیرفعال شد" : "مهارت فعال شد", "info");
                        refresh();
                      }}
                      className={`rounded-lg px-2 py-1 text-[11px] font-medium ${
                        s.isActive
                          ? "bg-emerald-soft text-emerald-ink"
                          : "bg-surface text-ink-soft ring-1 ring-line"
                      }`}
                    >
                      {s.isActive ? "فعال" : "غیرفعال"}
                    </button>
                    <button
                      onClick={async () => {
                        await fetch("/api/profile/skills", {
                          method: "DELETE",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: s.id }),
                        });
                        toast("مهارت حذف شد", "info");
                        refresh();
                      }}
                      className="rounded-lg p-1 text-rose-ink hover:bg-rose-soft"
                      aria-label="حذف مهارت"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-ink-soft">مهارت‌هایی که می‌خواهم یاد بگیرم</p>
            <ul className="space-y-2">
              {wanted.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/40 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{s.skill.titleFa}</p>
                    <p className="text-[11px] text-ink-soft">
                      {s.skill.category} · {tierLabel(s.skill.baseTier)}
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await fetch("/api/profile/skills", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: s.id }),
                      });
                      toast("نیاز مهارتی حذف شد", "info");
                      refresh();
                    }}
                    className="rounded-lg p-1 text-rose-ink hover:bg-rose-soft"
                    aria-label="حذف نیاز"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Mini-Courses CRUD */}
      <section className="no-print card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
            <BookOpen size={15} className="text-brand" />
            {editingCourseId ? "ویرایش مینی‌دوره" : "دوره‌ها و جلسات پیشنهادی من"}
          </h2>
          {editingCourseId && (
            <button
              onClick={() => {
                setEditingCourseId(null);
                setCourse({
                  skillId: "",
                  title: "",
                  description: "",
                  prerequisites: "",
                  durationUnits: 1,
                  syllabus: "آشنایی با مفاهیم پایه\nتمرین عملی روی پروژه\nجمع‌بندی و نقشه ادامه",
                });
              }}
              className="text-xs text-ink-soft hover:text-ink"
            >
              انصراف از ویرایش
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className="input-editorial"
            placeholder="عنوان مینی‌دوره (مثلاً پایتون از صفر تا حلقه)"
            value={course.title}
            onChange={(e) => setCourse({ ...course, title: e.target.value })}
          />
          <select
            className="input-editorial"
            value={course.skillId}
            onChange={(e) => setCourse({ ...course, skillId: e.target.value })}
          >
            <option value="">انتخاب مهارت مرتبط (از مهارت‌های تدریس شما)</option>
            {offered
              .filter((s) => s.isActive)
              .map((s) => (
                <option key={s.skill.id} value={s.skill.id}>
                  {s.skill.titleFa}
                </option>
              ))}
          </select>
          <input
            className="input-editorial"
            placeholder="توضیح کوتاه دوره (اختیاری)"
            value={course.description}
            onChange={(e) => setCourse({ ...course, description: e.target.value })}
          />
          <div className="flex gap-2">
            <input
              className="input-editorial flex-1"
              placeholder="پیش‌نیازها (اختیاری)"
              value={course.prerequisites}
              onChange={(e) => setCourse({ ...course, prerequisites: e.target.value })}
            />
            <select
              className="input-editorial w-36"
              value={course.durationUnits}
              onChange={(e) =>
                setCourse({ ...course, durationUnits: Number(e.target.value) as 0.5 | 1 })
              }
            >
              <option value={1}>۶۰ دقیقه (۱.۰)</option>
              <option value={0.5}>۳۰ دقیقه (۰.۵)</option>
            </select>
          </div>
        </div>

        <textarea
          className="input-editorial min-h-24"
          placeholder="سرفصل‌ها — هر مورد در یک خط (۳ تا ۵ مورد)"
          value={course.syllabus}
          onChange={(e) => setCourse({ ...course, syllabus: e.target.value })}
        />

        <button
          disabled={!course.title || !course.skillId}
          onClick={saveCourse}
          className="rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
        >
          {editingCourseId ? "ذخیره تغییرات دوره" : "افزودن مینی‌دوره"}
        </button>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {(courses.data?.courses ?? []).map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-line bg-surface-muted/45 p-3.5 text-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-ink">{c.title}</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[10px] ring-1 ring-line">
                    <Clock size={10} />
                    {c.durationUnits === 0.5 ? "۳۰ دقیقه" : "۶۰ دقیقه"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-brand">{c.skill.titleFa}</p>
                <p className="mt-1.5 text-[11px] text-ink-soft">
                  {safeJsonArr(c.syllabusJson).join(" · ")}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2 border-t border-line/70 pt-2">
                <button
                  onClick={() => {
                    setEditingCourseId(c.id);
                    setCourse({
                      skillId: c.skill.id,
                      title: c.title,
                      description: c.description ?? "",
                      prerequisites: c.prerequisites ?? "",
                      durationUnits: c.durationUnits === 0.5 ? 0.5 : 1,
                      syllabus: safeJsonArr(c.syllabusJson).join("\n"),
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-brand hover:bg-brand-soft"
                >
                  <Edit3 size={12} />
                  ویرایش
                </button>
                <button
                  onClick={async () => {
                    await fetch("/api/profile/courses", {
                      method: "DELETE",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: c.id }),
                    });
                    toast("مینی‌دوره حذف شد", "info");
                    refresh();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-rose-ink hover:bg-rose-soft"
                >
                  <Trash2 size={12} />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Availability Grid */}
      <section className="no-print card p-5">
        <h2 className="text-sm font-bold text-ink">ماتریس زمان آزاد هفتگی</h2>
        <p className="mt-0.5 text-xs text-ink-soft">
          الگوریتم کشف زنجیره از هم‌پوشانی زمان‌های آزاد برای محاسبه امتیاز هماهنگی استفاده می‌کند.
        </p>
        <div className="mt-4 space-y-2">
          {DAYS.map(([key, label]) => (
            <div key={key} className="flex flex-wrap items-center gap-2 text-xs">
              <span className="w-20 font-medium text-ink-soft">{label}</span>
              {SLOTS.map((slot) => {
                const on = (grid[key] ?? []).includes(slot);
                return (
                  <button
                    key={slot}
                    onClick={async () => {
                      const next = { ...grid };
                      const set = new Set(next[key] ?? []);
                      if (set.has(slot)) set.delete(slot);
                      else set.add(slot);
                      next[key] = [...set];
                      await fetch("/api/profile/skills", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: "profile", availabilityJson: JSON.stringify(next) }),
                      });
                      refresh();
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-medium transition ${
                      on
                        ? "bg-brand text-white shadow-xs"
                        : "border border-line bg-surface-muted/50 text-ink-soft hover:text-ink"
                    }`}
                  >
                    {on && <Check size={11} />}
                    {SLOT_FA[slot]}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <CelebrationModal
        open={celebrateBadge !== null}
        onClose={() => setCelebrateBadge(null)}
        badges={celebrateBadge ? [celebrateBadge] : []}
      />
    </div>
  );
}

function PassportCard({
  user,
  badges,
  offeredSkills,
  origin,
}: {
  user: {
    name: string;
    major: string;
    entryYear: number;
    studentId: string;
    bio: string | null;
    avatarColor: string;
    trustScore: number;
    xp: number;
    level: number;
    taughtHours: number;
    completedSessionsCount: number;
  };
  badges: { badgeCode: string }[];
  offeredSkills: UserSkill[];
  origin: string;
}) {
  const { toast } = useToast();
  const passportUrl = `${origin}/profile?student=${user.studentId}`;

  return (
    <section className="card overflow-hidden p-5 md:p-6">
      <div className="grid items-center gap-6 md:grid-cols-[1fr_190px]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-sm"
              style={{ background: user.avatarColor }}
            >
              {user.name.slice(0, 1)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-ink">{user.name}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2.5 py-0.5 text-[11px] font-semibold text-emerald-ink">
                  <ShieldCheck size={12} />
                  پاسپورت تاییدشده مهارت
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">
                {user.major} · ورودی <span className="tabular">{user.entryYear}</span> · شماره دانشجویی{" "}
                <span className="tabular">{user.studentId}</span>
              </p>
            </div>
          </div>

          {user.bio && <p className="mt-3 text-sm leading-7 text-ink-soft">{user.bio}</p>}

          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:max-w-md">
            <div className="rounded-xl border border-line bg-surface-muted/45 px-3 py-2">
              <p className="text-[10px] text-ink-soft">ساعات تدریس تاییدشده</p>
              <p className="tabular text-lg font-bold text-brand">{user.taughtHours}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface-muted/45 px-3 py-2">
              <p className="text-[10px] text-ink-soft">امتیاز اعتماد</p>
              <p className="tabular flex items-center gap-1 text-lg font-bold text-ink">
                <Star size={14} className="fill-amber text-amber" />
                {user.trustScore.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-muted/45 px-3 py-2">
              <p className="text-[10px] text-ink-soft">سطح فعلی</p>
              <p className="tabular text-lg font-bold text-ink">سطح {user.level}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {offeredSkills
              .filter((s) => s.isActive)
              .map((s) => (
                <span
                  key={s.id}
                  className="rounded-full border border-brand/25 bg-brand-soft px-3 py-1 text-xs font-medium text-brand"
                >
                  {s.skill.titleFa}
                </span>
              ))}
            {badges.map((b) => (
              <span
                key={b.badgeCode}
                className="inline-flex items-center gap-1 rounded-full border border-amber/35 bg-amber-soft px-2.5 py-1 text-xs font-medium text-amber-ink"
              >
                <Award size={12} />
                {BADGE_CATALOG[b.badgeCode]?.title ?? b.badgeCode}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface-muted/40 p-4">
          <div className="rounded-xl bg-white p-2 shadow-xs">
            <QRCodeSVG value={passportUrl} size={132} />
          </div>
          <p className="mt-2 text-center text-[11px] font-medium text-ink-soft">
            اسکن برای مشاهده پاسپورت عمومی
          </p>
          <div className="no-print mt-2.5 flex gap-1.5">
            <button
              onClick={() => {
                navigator.clipboard?.writeText(passportUrl);
                toast("لینک پاسپورت کپی شد", "success");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] text-ink hover:border-brand/40"
            >
              <Copy size={11} />
              کپی لینک
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] text-ink hover:border-brand/40"
            >
              <Printer size={11} />
              چاپ
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function safeJsonArr(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
