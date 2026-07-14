import type { ReactNode } from "react";
import Link from "next/link";

/** Tiêu đề trang: title + subtitle + vùng hành động bên phải. */
export function PageHeader({
  title,
  subtitle,
  action,
  backHref,
  backLabel,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {backHref && (
          <Link
            href={backHref}
            className="text-sm text-[var(--primary)] hover:underline"
          >
            ← {backLabel ?? "Quay lại"}
          </Link>
        )}
        <h2 className="mt-1 text-2xl font-bold text-[var(--foreground)]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}
