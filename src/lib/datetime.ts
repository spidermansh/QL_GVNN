// Helper thời gian: tính WEEK liên tục theo mốc khai giảng, duration & giờ theo phút.
// Mốc tuần 1 bắt đầu Thứ Hai 2024-10-07 (suy từ dữ liệu: 2024-10-10 = W1).
//
// TIMEZONE: mọi phép tính tuần lấy thành phần lịch (Y/M/D) từ getters địa phương
// — nhất quán với formatDate/dayOfWeek — nhưng SỐ HỌC khoảng cách dùng UTC
// (Date.UTC) để tránh lệch do DST. Việt Nam không có DST nên kết quả ổn định;
// cách này còn an toàn nếu deploy ở TZ khác.

import { HOURS_PER_SESSION } from "./constants";

/** Mốc bắt đầu tuần 1 (Thứ Hai 07/10/2024) — Date địa phương, để dựng lịch tuần. */
export const WEEK_ANCHOR = new Date(2024, 9, 7); // month 9 = October
/** Mốc tuần 1 dưới dạng mốc UTC (dùng cho số học khoảng cách, tránh DST). */
const WEEK_ANCHOR_UTC = Date.UTC(2024, 9, 7);
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

/** Mốc UTC nửa đêm của 1 ngày, lấy theo lịch địa phương của ngày đó. */
function utcMidnightOf(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Tính số tuần liên tục (WEEK) cho 1 ngày, đếm từ WEEK_ANCHOR.
 * Tuần 1 = tuần chứa mốc. Trả tối thiểu 1.
 */
export function weekNumber(date: Date): number {
  const diffMs = utcMidnightOf(date) - WEEK_ANCHOR_UTC;
  const week = Math.floor(diffMs / MS_PER_WEEK) + 1;
  return week < 1 ? 1 : week;
}

/** Ngày bắt đầu (Thứ Hai) của một WEEK number — Date địa phương. */
export function weekStartDate(week: number): Date {
  const d = new Date(WEEK_ANCHOR);
  d.setDate(d.getDate() + (week - 1) * 7);
  return d;
}

const DOW_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const DOW_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

/** Thứ trong tuần dạng "THU" (khớp dữ liệu Excel gốc). */
export function dayOfWeekEn(date: Date): string {
  return DOW_EN[date.getDay()];
}

/** Thứ trong tuần tiếng Việt "T5". */
export function dayOfWeekVi(date: Date): string {
  return DOW_VI[date.getDay()];
}

/**
 * Tính số phút giữa hai mốc "HH:mm". Trả 0 nếu không hợp lệ hoặc âm.
 */
export function durationMinutes(
  start: string | null | undefined,
  end: string | null | undefined,
): number {
  const s = parseHHmm(start);
  const e = parseHHmm(end);
  if (s === null || e === null) return 0;
  const diff = e - s;
  return diff > 0 ? diff : 0;
}

function parseHHmm(v: string | null | undefined): number | null {
  if (!v) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Quy đổi phút -> số giờ tính học phí / công GV.
 * Quy ước: mỗi 30' = 0.5 (1 buổi chuẩn). Buổi khác 30' quy đổi tỷ lệ theo phút/60.
 * KHÔNG âm thầm fallback: minutes <= 0 trả về 0 (caller phải tự validate/đặt mặc định).
 */
export function hoursFromMinutes(minutes: number): number {
  if (!minutes || minutes <= 0) return 0;
  return Math.round((minutes / 60) * 1000) / 1000;
}

/** Giờ mặc định cho 1 buổi khi không nhập giờ bắt đầu/kết thúc (0.5 = 30'). */
export const DEFAULT_SESSION_HOURS = HOURS_PER_SESSION;

/** Chuẩn hóa "HH:mm" (chấp nhận rỗng -> null). */
export function normalizeTime(v: string | null | undefined): string | null {
  return parseHHmm(v) === null ? null : (v as string).trim();
}
