"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Award, Sparkles, X } from "lucide-react";
import { BADGE_CATALOG } from "@/lib/utils";

export function fireConfetti() {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  confetti({
    particleCount: 70,
    spread: 68,
    origin: { y: 0.68 },
    colors: ["#1D4ED8", "#FF5C1B", "#F59E0B", "#059669"],
  });
}

export function CelebrationModal({
  open,
  onClose,
  badges,
  leveledUp,
  newLevel,
}: {
  open: boolean;
  onClose: () => void;
  badges: string[];
  leveledUp?: boolean;
  newLevel?: number;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="card relative w-full max-w-md p-6 text-center"
          >
            <button
              onClick={onClose}
              className="absolute start-4 top-4 rounded-full p-1 text-ink-soft hover:bg-surface-muted"
              aria-label="بستن"
            >
              <X size={16} />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-soft text-amber-ink">
              {leveledUp ? <Sparkles size={26} /> : <Award size={26} />}
            </div>
            <h3 className="mt-4 text-lg font-bold text-ink">
              {leveledUp ? `تبریک! به سطح ${newLevel} ارتقا یافتید` : "دستاورد جدید باز شد!"}
            </h3>
            <p className="mt-1 text-xs text-ink-soft">
              تعهد و مشارکت فعال شما در چرخه‌های آموزشی ثبت شد.
            </p>
            {badges.length > 0 && (
              <div className="mt-4 space-y-2 text-start">
                {badges.map((code) => (
                  <div
                    key={code}
                    className="flex items-center gap-3 rounded-xl border border-amber/30 bg-amber-soft/60 px-3.5 py-2.5"
                  >
                    <Award size={18} className="shrink-0 text-amber-ink" />
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {BADGE_CATALOG[code]?.title ?? code}
                      </p>
                      <p className="text-[11px] text-ink-soft">
                        {BADGE_CATALOG[code]?.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={onClose}
              className="mt-5 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-hover"
            >
              ادامه
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
