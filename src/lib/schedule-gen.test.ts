import { describe, it, expect } from "vitest";
import {
  generateSessions,
  dateForWeekDay,
  addMinutes,
  sessionKey,
  type ResolvedTemplate,
} from "./schedule-gen";
import { weekNumber } from "./datetime";

describe("schedule-gen — helpers", () => {
  it("dateForWeekDay: tuần 1 + T2(1) = mốc 07/10/2024", () => {
    const d = dateForWeekDay(1, 1);
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(9); // October
    expect(d.getDate()).toBe(7);
    expect(weekNumber(d)).toBe(1);
  });
  it("dateForWeekDay: CN(0) rơi cuối tuần (13/10 tuần 1)", () => {
    const d = dateForWeekDay(1, 0);
    expect(d.getDate()).toBe(13);
    expect(d.getDay()).toBe(0);
  });
  it("addMinutes: 08:35 + 30 = 09:05", () => {
    expect(addMinutes("08:35", 30)).toBe("09:05");
  });
  it("addMinutes: 23:50 + 30 = 00:20 (wrap trong ngày)", () => {
    expect(addMinutes("23:50", 30)).toBe("00:20");
  });
  it("sessionKey: gồm ngày + giờ + GV", () => {
    const d = new Date(2025, 0, 6); // 06/01/2025
    expect(sessionKey(d, "08:00", 3)).toBe("2025-01-06|08:00|3");
  });
});

function tmpl(over: Partial<ResolvedTemplate> = {}): ResolvedTemplate {
  return {
    id: 1,
    teacherId: 10,
    dayOfWeek: 1, // T2
    startTime: "08:00",
    durationMin: 30,
    grade: "GRADE 1",
    studentIds: [100],
    ...over,
  };
}

describe("schedule-gen — sinh buổi", () => {
  it("sinh 1 template cho 1 tuần -> 1 buổi, giờ = 0.5", () => {
    const r = generateSessions([tmpl()], 1, 1, new Set());
    expect(r.toCreate).toHaveLength(1);
    expect(r.skipped).toBe(0);
    const s = r.toCreate[0];
    expect(s.hourForStudent).toBe(0.5);
    expect(s.hourForTeacher).toBe(0.5);
    expect(s.endTime).toBe("08:30");
    expect(s.studentIds).toEqual([100]);
    expect(s.week).toBe(1);
  });

  it("sinh cho khoảng 3 tuần -> 3 buổi", () => {
    const r = generateSessions([tmpl()], 1, 3, new Set());
    expect(r.toCreate).toHaveLength(3);
    expect(r.toCreate.map((s) => s.week)).toEqual([1, 2, 3]);
  });

  it("chống trùng với buổi đã tồn tại (existingKeys)", () => {
    const date = dateForWeekDay(1, 1);
    const key = sessionKey(date, "08:00", 10);
    const r = generateSessions([tmpl()], 1, 1, new Set([key]));
    expect(r.toCreate).toHaveLength(0);
    expect(r.skipped).toBe(1);
  });

  it("chống trùng nội bộ: 2 template cùng ngày+giờ+GV -> 1 buổi", () => {
    const a = tmpl({ id: 1, studentIds: [100] });
    const b = tmpl({ id: 2, studentIds: [200] });
    const r = generateSessions([a, b], 1, 1, new Set());
    expect(r.toCreate).toHaveLength(1);
    expect(r.skipped).toBe(1);
  });

  it("khung không HV -> bỏ qua", () => {
    const r = generateSessions([tmpl({ studentIds: [] })], 1, 1, new Set());
    expect(r.toCreate).toHaveLength(0);
    expect(r.skipped).toBe(1);
  });

  it("fromWeek > toWeek vẫn xử lý đúng (tự đảo)", () => {
    const r = generateSessions([tmpl()], 3, 1, new Set());
    expect(r.toCreate).toHaveLength(3);
  });

  it("template khác GV/giờ không bị coi là trùng", () => {
    const a = tmpl({ id: 1, teacherId: 10, startTime: "08:00" });
    const b = tmpl({ id: 2, teacherId: 11, startTime: "08:00" });
    const c = tmpl({ id: 3, teacherId: 10, startTime: "09:00" });
    const r = generateSessions([a, b, c], 1, 1, new Set());
    expect(r.toCreate).toHaveLength(3);
  });
});
