import { describe, it, expect } from "vitest";
import {
  weekNumber,
  weekStartDate,
  durationMinutes,
  hoursFromMinutes,
  dayOfWeekEn,
  normalizeTime,
} from "./datetime";

describe("datetime — tính tuần liên tục", () => {
  it("2024-10-10 = tuần 1 (khớp dữ liệu Excel)", () => {
    expect(weekNumber(new Date(2024, 9, 10))).toBe(1);
  });
  it("2024-12-30 = tuần 13 (mốc T2 07/10)", () => {
    // anchor 07/10 T2; 30/12 là T2 của tuần thứ 13
    expect(weekNumber(new Date(2024, 11, 30))).toBe(13);
  });
  it("ngày trước mốc trả tối thiểu 1", () => {
    expect(weekNumber(new Date(2024, 8, 1))).toBe(1);
  });
});

describe("datetime — biên tuần (giao tuần/tháng/năm)", () => {
  it("mốc 07/10/2024 = tuần 1, ngày cuối tuần 1 (13/10 CN) vẫn tuần 1", () => {
    expect(weekNumber(new Date(2024, 9, 7))).toBe(1);
    expect(weekNumber(new Date(2024, 9, 13))).toBe(1);
  });
  it("14/10/2024 (T2 kế tiếp) = tuần 2", () => {
    expect(weekNumber(new Date(2024, 9, 14))).toBe(2);
  });
  it("giao năm: 31/12/2024 và 01/01/2025 cùng thuộc 1 tuần liên tục", () => {
    // 30/12/2024 = tuần 13 (T2). 31/12 và 01/01/2025 vẫn tuần 13.
    expect(weekNumber(new Date(2024, 11, 31))).toBe(13);
    expect(weekNumber(new Date(2025, 0, 1))).toBe(13);
  });
  it("weekStartDate luôn trả Thứ Hai (getDay=1)", () => {
    for (const w of [1, 5, 13, 40, 86]) {
      expect(weekStartDate(w).getDay()).toBe(1);
    }
  });
  it("weekStartDate(week) round-trip với weekNumber", () => {
    for (const w of [1, 2, 13, 40, 60]) {
      expect(weekNumber(weekStartDate(w))).toBe(w);
    }
  });
  it("weekNumber ổn định bất kể giờ trong ngày (không lệch do TZ)", () => {
    const morning = new Date(2025, 0, 1, 0, 30);
    const night = new Date(2025, 0, 1, 23, 45);
    expect(weekNumber(morning)).toBe(weekNumber(night));
  });
});

describe("datetime — duration & giờ", () => {
  it("08:35 -> 09:05 = 30 phút", () => {
    expect(durationMinutes("08:35", "09:05")).toBe(30);
  });
  it("end trước start -> 0", () => {
    expect(durationMinutes("09:05", "08:35")).toBe(0);
  });
  it("thời gian không hợp lệ -> 0", () => {
    expect(durationMinutes("abc", "09:00")).toBe(0);
    expect(durationMinutes(null, null)).toBe(0);
  });
  it("30 phút -> 0.5 giờ", () => {
    expect(hoursFromMinutes(30)).toBe(0.5);
  });
  it("60 phút -> 1 giờ", () => {
    expect(hoursFromMinutes(60)).toBe(1);
  });
  it("0 phút -> 0 (KHÔNG âm thầm fallback 0.5)", () => {
    expect(hoursFromMinutes(0)).toBe(0);
    expect(hoursFromMinutes(-10)).toBe(0);
  });
});

describe("datetime — helpers khác", () => {
  it("dayOfWeekEn", () => {
    expect(dayOfWeekEn(new Date(2024, 9, 10))).toBe("THU"); // 10/10/2024 là Thứ Năm
  });
  it("normalizeTime", () => {
    expect(normalizeTime("08:35")).toBe("08:35");
    expect(normalizeTime("")).toBeNull();
    expect(normalizeTime("99:99")).toBeNull();
  });
});
