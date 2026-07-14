import type { ReactNode } from "react";

/** Thẻ nền chung (surface + border + radius token). */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

type Accent = "neutral" | "primary" | "success" | "warning" | "danger";

const accentText: Record<Accent, string> = {
  neutral: "text-[var(--foreground)]",
  primary: "text-[var(--primary)]",
  success: "text-[var(--success)]",
  warning: "text-[var(--warning)]",
  danger: "text-[var(--danger)]",
};

/** Thẻ số liệu KPI (thay KpiCard/Stat/Card trùng lặp). */
export function StatCard({
  label,
  value,
  hint,
  accent = "primary",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: Accent;
  href?: string;
}) {
  const inner = (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm transition hover:shadow">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${accentText[accent]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--muted-2)]">{hint}</p>}
    </div>
  );
  if (href) {
    return (
      <a href={href} className="block">
        {inner}
      </a>
    );
  }
  return inner;
}
