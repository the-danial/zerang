"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: ToastKind };

const ToastCtx = createContext<{
  toast: (message: string, kind?: ToastKind) => void;
}>({
  toast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev, { id, message, kind }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="no-print pointer-events-none fixed bottom-24 start-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 md:bottom-6">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="glass pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm shadow-lg"
            >
              {item.kind === "success" && <CheckCircle2 size={16} className="shrink-0 text-emerald" />}
              {item.kind === "error" && <AlertCircle size={16} className="shrink-0 text-rose" />}
              {item.kind === "info" && <Info size={16} className="shrink-0 text-brand" />}
              <span className="flex-1 text-xs leading-5 text-ink">{item.message}</span>
              <button
                onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
                className="text-ink-soft hover:text-ink"
                aria-label="بستن"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
