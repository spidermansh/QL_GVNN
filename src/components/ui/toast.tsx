"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastCtx {
  show: (message: string, tone?: ToastTone) => void;
}

const Ctx = createContext<ToastCtx | null>(null);

/** Hook phát toast: const { show } = useToast(). */
export function useToast(): ToastCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast phải nằm trong <ToastProvider>");
  return ctx;
}

const toneCls: Record<ToastTone, string> = {
  success: "border-[var(--success)] text-[var(--success)]",
  error: "border-[var(--danger)] text-[var(--danger)]",
  info: "border-[var(--primary)] text-[var(--primary)]",
};

let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const show = useCallback((message: string, tone: ToastTone = "info") => {
    const id = ++counter;
    setItems((cur) => [...cur, { id, message, tone }]);
    setTimeout(() => {
      setItems((cur) => cur.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`flex items-center gap-2 rounded-lg border-l-4 bg-[var(--surface)] px-4 py-3 text-sm shadow-lg ${toneCls[t.tone]}`}
          >
            <span aria-hidden="true">
              {t.tone === "success" ? "✓" : t.tone === "error" ? "✕" : "ℹ"}
            </span>
            <span className="text-[var(--foreground)]">{t.message}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

/**
 * Đọc query ?toast=...&tone=... rồi phát toast một lần (thay banner ?saved=/?msg=).
 * Đặt trong 1 client component nhỏ ở trang cần.
 */
export function ToastFromQuery({
  message,
  tone = "success",
}: {
  message: string | null;
  tone?: ToastTone;
}) {
  const { show } = useToast();
  useEffect(() => {
    if (message) show(message, tone);
    // chỉ chạy 1 lần theo message
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);
  return null;
}
