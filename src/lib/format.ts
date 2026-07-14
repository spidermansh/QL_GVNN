// Định dạng hiển thị: tiền VND, ngày dd/MM/yyyy, giờ HH:mm.

/** Định dạng tiền VND: 1000000 -> "1.000.000đ". */
export function formatVND(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "0đ";
  }
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "đ";
}

/** Định dạng ngày dd/MM/yyyy. */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Định dạng số giờ: 51.8 -> "51,8h". */
export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(hours)) {
    return "0h";
  }
  return (
    new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(hours) +
    "h"
  );
}

/** Định dạng số buổi (có thể lẻ): 19 -> "19", 19.5 -> "19,5". */
export function formatSessions(count: number | null | undefined): string {
  if (count === null || count === undefined || Number.isNaN(count)) {
    return "0";
  }
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(
    count,
  );
}

/** Định dạng phần trăm: 58.8 -> "58,8%". */
export function formatPercent(pct: number | null | undefined): string {
  if (pct === null || pct === undefined || Number.isNaN(pct)) {
    return "0%";
  }
  return (
    new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(pct) +
    "%"
  );
}

/** Nhãn tháng: (1, 2026) -> "01/2026". */
export function formatMonth(month: number, year: number): string {
  return `${String(month).padStart(2, "0")}/${year}`;
}
