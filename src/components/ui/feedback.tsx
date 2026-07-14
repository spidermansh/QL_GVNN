import type { ReactNode } from "react";

/** Trạng thái rỗng cho bảng/danh sách. */
export function EmptyState({
  icon = "📭",
  title,
  hint,
  action,
}: {
  icon?: string;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <span className="text-3xl" aria-hidden="true">
        {icon}
      </span>
      <p className="mt-3 font-medium text-[var(--foreground)]">{title}</p>
      {hint && <p className="mt-1 text-sm text-[var(--muted-2)]">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Khối skeleton (loading placeholder). */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[var(--surface-2)] ${className}`}
      aria-hidden="true"
    />
  );
}

/** Skeleton dạng bảng (n hàng). */
export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}
