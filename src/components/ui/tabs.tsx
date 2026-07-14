import Link from "next/link";

export interface TabItem {
  href: string;
  label: string;
  active: boolean;
}

/** Thanh tab điều hướng bằng link (server-friendly). */
export function Tabs({ items }: { items: TabItem[] }) {
  return (
    <div className="flex gap-2 border-b border-[var(--border)]">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
            t.active
              ? "border-[var(--primary)] text-[var(--primary)]"
              : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
