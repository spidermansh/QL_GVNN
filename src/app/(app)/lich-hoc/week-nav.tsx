import Link from "next/link";

/** Nút điều hướng tuần trước/sau cho trang Lịch học. */
export function WeekNav({
  disabled,
  target,
  label,
}: {
  disabled: boolean;
  target: number;
  label: string;
}) {
  if (disabled) {
    return (
      <span className="cursor-not-allowed rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--muted-2)]">
        {label}
      </span>
    );
  }
  return (
    <Link
      href={`/lich-hoc?week=${target}`}
      className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-sm text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
    >
      {label}
    </Link>
  );
}
