"use client";

/** Nút In — gọi window.print(). Ẩn khi in (no-print). */
export function PrintButton({ label = "In phiếu" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
    >
      {label}
    </button>
  );
}
