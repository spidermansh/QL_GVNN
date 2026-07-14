// B1: Logic sinh buổi học từ TKB mẫu — PURE (không import Prisma).
// Nhận templates đã resolve (mỗi khung kèm danh sách studentIds) + khoảng tuần
// + tập khóa buổi đã tồn tại, trả về danh sách buổi cần tạo và số bỏ qua.

import { weekStartDate, dayOfWeekEn, hoursFromMinutes } from "./datetime";

/** 1 khung lịch mẫu đã resolve HV (lớp -> danh sách HV). */
export interface ResolvedTemplate {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0=CN..6=T7
  startTime: string; // "HH:mm"
  durationMin: number;
  grade: string | null;
  studentIds: number[];
}

/** Buổi học cần tạo (chưa ghi DB). */
export interface GeneratedSession {
  templateId: number;
  date: Date;
  week: number;
  dayOfWeek: string; // EN "MON"..
  month: number;
  year: number;
  teacherId: number;
  grade: string | null;
  startTime: string;
  endTime: string;
  durationMin: number;
  hourForStudent: number;
  hourForTeacher: number;
  studentIds: number[];
}

export interface GenerateResult {
  toCreate: GeneratedSession[];
  skipped: number; // số khung bị bỏ qua vì đã tồn tại
}

/** Ngày thực của 1 khung trong 1 tuần (theo WEEK number + dayOfWeek). */
export function dateForWeekDay(week: number, dayOfWeek: number): Date {
  const monday = weekStartDate(week); // Thứ Hai (getDay=1)
  const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // CN -> cuối tuần
  const d = new Date(monday);
  d.setDate(d.getDate() + offset);
  return d;
}

/** Cộng phút vào "HH:mm" -> "HH:mm" (giới hạn trong ngày). */
export function addMinutes(hhmm: string, minutes: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return hhmm;
  const total = Number(m[1]) * 60 + Number(m[2]) + minutes;
  const h = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/**
 * Khóa chống trùng buổi: ngày (yyyy-mm-dd) + giờ bắt đầu + GV.
 * Dùng cho cả buổi hiện có lẫn buổi sắp sinh.
 */
export function sessionKey(
  date: Date,
  startTime: string,
  teacherId: number,
): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}|${startTime}|${teacherId}`;
}

/**
 * Sinh danh sách buổi cho khoảng tuần [fromWeek, toWeek] từ templates.
 * existingKeys: tập khóa buổi đã tồn tại (từ DB) để chống trùng.
 * Trong 1 lần sinh cũng tự chống trùng nội bộ (2 template trùng khung).
 */
export function generateSessions(
  templates: ResolvedTemplate[],
  fromWeek: number,
  toWeek: number,
  existingKeys: Set<string>,
): GenerateResult {
  const toCreate: GeneratedSession[] = [];
  const seen = new Set<string>(existingKeys);
  let skipped = 0;

  const lo = Math.min(fromWeek, toWeek);
  const hi = Math.max(fromWeek, toWeek);

  for (let week = lo; week <= hi; week++) {
    for (const t of templates) {
      if (t.studentIds.length === 0) {
        // Khung không có HV -> bỏ qua (không tạo buổi rỗng).
        skipped++;
        continue;
      }
      const date = dateForWeekDay(week, t.dayOfWeek);
      const key = sessionKey(date, t.startTime, t.teacherId);
      if (seen.has(key)) {
        skipped++;
        continue;
      }
      seen.add(key);
      const hour = hoursFromMinutes(t.durationMin);
      toCreate.push({
        templateId: t.id,
        date,
        week,
        dayOfWeek: dayOfWeekEn(date),
        month: date.getMonth() + 1,
        year: date.getFullYear(),
        teacherId: t.teacherId,
        grade: t.grade,
        startTime: t.startTime,
        endTime: addMinutes(t.startTime, t.durationMin),
        durationMin: t.durationMin,
        hourForStudent: hour,
        hourForTeacher: hour,
        studentIds: t.studentIds,
      });
    }
  }

  return { toCreate, skipped };
}
