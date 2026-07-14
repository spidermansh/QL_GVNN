"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { NAV_ITEMS } from "@/lib/nav";
import { roleLabel } from "@/lib/role-label";
import { ThemeToggle } from "@/components/theme-toggle";

interface Props {
  name: string;
  role: string;
  alertCount?: number;
  onMenuClick?: () => void;
}

export function Topbar({ name, role, alertCount = 0, onMenuClick }: Props) {
  const pathname = usePathname();
  const current =
    NAV_ITEMS.find((i) =>
      i.href === "/" ? pathname === "/" : pathname.startsWith(i.href),
    )?.label ?? "Kim Academy";

  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Mở menu"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-lg text-[var(--foreground)] transition hover:bg-[var(--surface-2)] md:hidden"
        >
          ☰
        </button>
        <h1 className="text-base font-semibold text-[var(--foreground)] sm:text-lg">
          {current}
        </h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <ThemeToggle />
        <Link
          href="/canh-bao"
          aria-label={`Cảnh báo${alertCount > 0 ? ` (${alertCount})` : ""}`}
          className="relative rounded-lg border border-[var(--border)] px-3 py-1.5 text-lg transition hover:bg-[var(--surface-2)]"
          title="Cảnh báo"
        >
          🔔
          {alertCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
              {alertCount}
            </span>
          )}
        </Link>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-[var(--foreground)]">{name}</p>
          <p className="text-xs text-[var(--muted)]">{roleLabel(role)}</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-sm text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
          >
            Đăng xuất
          </button>
        </form>
      </div>
    </header>
  );
}
