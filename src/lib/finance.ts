// Module tài chính thuần (pure functions) — KHÔNG import Prisma.
// Nhận dữ liệu qua tham số để dễ unit test độc lập.
// Mọi công thức nghiệp vụ tập trung ở đây, không rải trong component.

import {
  PRICE_PER_HOUR_STUDENT,
  PRICE_PER_SESSION,
} from "./constants";

/** Khoản thu tối thiểu cần cho tính toán. */
export interface PaymentLike {
  amount: number;
}

/** Buổi học của HV (đã điểm danh) tối thiểu cần cho tính toán. */
export interface SessionStudentLike {
  attended: boolean;
  hourForStudent: number;
}

/** Buổi dạy của GV trong tháng tối thiểu cần cho tính lương. */
export interface TeacherSessionLike {
  hourForTeacher: number;
}

/** Tổng đã thu (VND) = Σ amount. */
export function tongDaThu(payments: PaymentLike[]): number {
  return payments.reduce((sum, p) => sum + (p.amount || 0), 0);
}

/**
 * Giờ đã học = Σ hourForStudent của các buổi HV đã điểm danh (attended).
 * Chỉ tính buổi attended === true.
 */
export function gioDaHoc(sessionStudents: SessionStudentLike[]): number {
  return sessionStudents
    .filter((ss) => ss.attended)
    .reduce((sum, ss) => sum + (ss.hourForStudent || 0), 0);
}

/** Tiền đã học (doanh thu ghi nhận, VND) = giờ đã học × 200.000. */
export function tienDaHoc(gio: number): number {
  return Math.round(gio * PRICE_PER_HOUR_STUDENT);
}

/** Số dư (VND) = đã thu − tiền đã học. */
export function soDu(daThu: number, tienHoc: number): number {
  return daThu - tienHoc;
}

/** Số buổi còn lại = số dư / 100.000 (có thể lẻ). */
export function soBuoiConLai(du: number): number {
  return du / PRICE_PER_SESSION;
}

/** Số buổi đã nộp = đã thu / 100.000. */
export function soBuoiDaNop(daThu: number): number {
  return daThu / PRICE_PER_SESSION;
}

/**
 * Lương GV trong tháng (VND) = Σ hourForTeacher × đơn giá/giờ theo năm.
 * Làm tròn về đồng.
 */
export function luongGVThang(
  sessionsTrongThang: TeacherSessionLike[],
  ratePerHour: number,
): number {
  const gioDay = sessionsTrongThang.reduce(
    (sum, s) => sum + (s.hourForTeacher || 0),
    0,
  );
  return Math.round(gioDay * ratePerHour);
}

/** Tổng giờ dạy của GV (không nhân đơn giá). */
export function gioDayGV(sessions: TeacherSessionLike[]): number {
  return sessions.reduce((sum, s) => sum + (s.hourForTeacher || 0), 0);
}

/** Cảnh báo hết học phí khi số dư <= 0. */
export function hetHocPhi(du: number): boolean {
  return du <= 0;
}

// ---- Báo cáo tổng hợp (thu - chi - lợi nhuận) ----

/** Lợi nhuận = doanh thu ghi nhận (tiền đã học) − chi lương GV. */
export function loiNhuan(doanhThuGhiNhan: number, chiLuong: number): number {
  return doanhThuGhiNhan - chiLuong;
}

/**
 * Tỉ suất lợi nhuận (%) = lợi nhuận / doanh thu ghi nhận × 100.
 * Trả 0 nếu doanh thu = 0 (tránh chia 0).
 */
export function tySuatLoiNhuan(
  doanhThuGhiNhan: number,
  chiLuong: number,
): number {
  if (!doanhThuGhiNhan) return 0;
  return (loiNhuan(doanhThuGhiNhan, chiLuong) / doanhThuGhiNhan) * 100;
}

// ---- Cảnh báo ----

/** Ngưỡng "sắp hết học phí" (VND). */
export const NGUONG_SAP_HET = 500_000;

export type MucCanhBao = "do" | "vang" | "none";

/**
 * Mức cảnh báo học phí theo số dư:
 * - "do": số dư <= 0 (hết học phí)
 * - "vang": 0 < số dư <= 500.000 (sắp hết)
 * - "none": còn đủ
 */
export function mucCanhBaoSoDu(du: number): MucCanhBao {
  if (du <= 0) return "do";
  if (du <= NGUONG_SAP_HET) return "vang";
  return "none";
}

/** Giờ học của HV ở 3 tuần liên tiếp (N là tuần đang xét). */
export interface GioBaTuan {
  wN: number;
  wN1: number;
  wN2: number;
}

/**
 * Cảnh báo nghỉ theo tuần (logic sheet "CẢNH BÁO TUẦN"):
 * - "do": cả 3 tuần N, N-1, N-2 đều = 0 giờ (nghỉ 3 tuần liên tiếp — nguy cơ bỏ học)
 * - "vang": tuần N = 0 giờ nhưng N-1 hoặc N-2 có học (mới nghỉ)
 * - "none": tuần N có học
 */
export function canhBaoNghi(h: GioBaTuan): MucCanhBao {
  const total = h.wN + h.wN1 + h.wN2;
  if (total === 0) return "do";
  if (h.wN === 0) return "vang";
  return "none";
}
