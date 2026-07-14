import type { ReactNode } from "react";
import { EmptyState } from "./feedback";

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Render ô; nhận cả row để tùy biến. */
  cell: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
}

const alignCls: Record<string, string> = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

/**
 * Bảng dữ liệu chung: header + empty state + tô màu điều kiện theo hàng.
 * Phân trang truyền vào qua `footer` (dùng <Pagination/>).
 */
export function Table<T>({
  columns,
  rows,
  keyOf,
  rowClassName,
  emptyTitle = "Không có dữ liệu",
  emptyHint,
  footer,
}: {
  columns: Column<T>[];
  rows: T[];
  keyOf: (row: T) => string | number;
  rowClassName?: (row: T) => string;
  emptyTitle?: string;
  emptyHint?: string;
  footer?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-4 py-3 font-medium ${alignCls[c.align ?? "left"]} ${c.className ?? ""}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <EmptyState title={emptyTitle} hint={emptyHint} />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={keyOf(row)}
                  className={
                    rowClassName?.(row) ?? "hover:bg-[var(--surface-2)]"
                  }
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-4 py-3 text-[var(--foreground)] ${alignCls[c.align ?? "left"]} ${c.className ?? ""}`}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}
