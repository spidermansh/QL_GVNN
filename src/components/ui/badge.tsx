import type { ReactNode } from "react";

type Tone = "neutral" | "primary" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral:
    "bg-[var(--surface-2)] text-[var(--muted)]",
  primary: "bg-[var(--primary-soft)] text-[var(--primary)]",
  success: "bg-[var(--success-soft)] text-[var(--success)]",
  warning: "bg-[var(--warning-soft)] text-[var(--warning)]",
  danger: "bg-[var(--danger-soft)] text-[var(--danger)]",
};

/** Nhãn trạng thái nhỏ. Luôn kèm text (không chỉ dựa màu → accessibility). */
export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * StatusPill: badge kèm chấm màu + nhãn văn bản.
 * Chấm chỉ là phụ trợ; nhãn text luôn hiển thị để không phụ thuộc màu.
 */
export function StatusPill({
  tone = "neutral",
  label,
}: {
  tone?: Tone;
  label: string;
}) {
  const dot: Record<Tone, string> = {
    neutral: "bg-[var(--muted-2)]",
    primary: "bg-[var(--primary)]",
    success: "bg-[var(--success)]",
    warning: "bg-[var(--warning)]",
    danger: "bg-[var(--danger)]",
  };
  return (
    <Badge tone={tone}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${dot[tone]}`}
        aria-hidden="true"
      />
      {label}
    </Badge>
  );
}
