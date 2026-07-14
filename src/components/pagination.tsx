import Link from "next/link";
import { buildQuery } from "@/lib/url";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  /** basePath ví dụ "/hoc-vien" */
  basePath: string;
  /** các query hiện tại để giữ khi đổi trang */
  query: Record<string, string | number | undefined | null>;
  /** tên tham số trang (mặc định "page") */
  pageParam?: string;
}

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  query,
  pageParam = "page",
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <span>
        Hiển thị <b>{from}</b>–<b>{to}</b> / <b>{total}</b> bản ghi
      </span>
      <div className="flex items-center gap-2">
        <PageLink
          disabled={prevDisabled}
          href={basePath + buildQuery(query, { [pageParam]: page - 1 })}
          label="‹ Trước"
        />
        <span className="px-2">
          Trang {page}/{totalPages}
        </span>
        <PageLink
          disabled={nextDisabled}
          href={basePath + buildQuery(query, { [pageParam]: page + 1 })}
          label="Sau ›"
        />
      </div>
    </div>
  );
}

function PageLink({
  disabled,
  href,
  label,
}: {
  disabled: boolean;
  href: string;
  label: string;
}) {
  if (disabled) {
    return (
      <span className="cursor-not-allowed rounded-lg border border-slate-200 px-3 py-1.5 text-slate-300">
        {label}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-600 transition hover:bg-slate-50"
    >
      {label}
    </Link>
  );
}
