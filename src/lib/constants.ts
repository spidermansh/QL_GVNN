// Hằng số nghiệp vụ Kim Academy (đã kiểm chứng khớp dữ liệu Excel gốc).

/** 1 buổi = 100.000đ/học viên. */
export const PRICE_PER_SESSION = 100_000;

/** 1 buổi = 30 phút = 0.5 giờ. */
export const HOURS_PER_SESSION = 0.5;

/** Học phí tính theo giờ cho học viên: 1h = 200.000đ (vì 0.5h = 100.000đ). */
export const PRICE_PER_HOUR_STUDENT = 200_000;

/** Vai trò người dùng. */
export const ROLES = {
  ADMIN: "ADMIN",
  ACCOUNTANT: "ACCOUNTANT",
  ACADEMIC: "ACADEMIC",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Trạng thái học viên. */
export const STUDENT_STATUS = {
  ACTIVE: "ACTIVE",
  STOPPED: "STOPPED",
} as const;
