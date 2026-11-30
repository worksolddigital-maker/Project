import { AnimatePresence, motion } from "motion/react";
import { TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import type { NoticeTone } from "./notices";

/**
 * Shows only storage problems (e.g. a save that failed). Nothing is on screen
 * while everything works.
 */
export function DemoNotices() {
  const [notices, setNotices] = useState<{ id: number; message: string; tone: NoticeTone }[]>([]);

  useEffect(() => {
    let n = 0;
    const onNotice = (e: Event) => {
      const { message, tone } = (e as CustomEvent<{ message: string; tone: NoticeTone }>).detail;
      if (tone === "info") return;
      setNotices((list) => (list.some((x) => x.message === message) ? list : [...list.slice(-1), { id: ++n, message, tone }]));
    };
    window.addEventListener("demo:notice", onNotice);
    return () => window.removeEventListener("demo:notice", onNotice);
  }, []);

  return (
    <div className="no-print pointer-events-none fixed right-[max(12px,env(safe-area-inset-right,0px))] bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-[65] flex w-[min(360px,calc(100vw-24px))] flex-col gap-2">
      <AnimatePresence>
        {notices.map((n) => (
          <motion.div
            key={n.id}
            role="alert"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className={cn(
              "glass-strong pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs",
              n.tone === "error" ? "border-neg/30 text-neg" : "border-warn/30 text-warn",
            )}
          >
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span className="flex-1">{n.message}</span>
            <button type="button" className="shrink-0 opacity-70 hover:opacity-100" aria-label="Dispensar aviso" onClick={() => setNotices((l) => l.filter((x) => x.id !== n.id))}>
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
