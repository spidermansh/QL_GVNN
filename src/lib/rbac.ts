// Kiểm soát truy cập theo vai trò (RBAC) — enforce ở Server Action, không chỉ ẩn nút.
import { getCurrentUser } from "./auth";
import type { SessionData } from "./session";

export type Role = "ADMIN" | "ACCOUNTANT" | "ACADEMIC";

/** Lỗi phân quyền — bắt ở Server Action để trả thông báo tiếng Việt. */
export class ForbiddenError extends Error {
  constructor(message = "Bạn không có quyền thực hiện thao tác này.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class UnauthenticatedError extends Error {
  constructor(message = "Vui lòng đăng nhập.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/**
 * Yêu cầu user hiện tại thuộc một trong các vai trò cho phép.
 * Ném lỗi nếu chưa đăng nhập hoặc sai vai trò.
 */
export async function requireRole(
  allowed: Role[],
): Promise<SessionData> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  if (!allowed.includes(user.role as Role)) {
    throw new ForbiddenError();
  }
  return user;
}

/** Kiểm tra quyền (không ném lỗi) — dùng để ẩn/hiện nút trong UI. */
export function can(role: string | undefined, allowed: Role[]): boolean {
  return !!role && allowed.includes(role as Role);
}

/**
 * A7: dùng cho các Server Action trả về void (delete/toggle) — không ném lỗi trần.
 * Trả về user nếu có quyền; nếu không, trả null (caller nên return sớm, không thao tác).
 */
export async function checkRole(allowed: Role[]): Promise<SessionData | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (!allowed.includes(user.role as Role)) return null;
  return user;
}

/** Nhóm quyền theo module (dùng chung UI + action). */
export const PERMISSIONS = {
  // Học viên: ADMIN/ACADEMIC sửa; ACCOUNTANT chỉ xem
  studentWrite: ["ADMIN", "ACADEMIC"] as Role[],
  // Giáo viên: chỉ ADMIN sửa/xóa
  teacherWrite: ["ADMIN"] as Role[],
  // Buổi học: ADMIN/ACADEMIC nhập/sửa/xóa
  sessionWrite: ["ADMIN", "ACADEMIC"] as Role[],
  // Thu học phí: ADMIN/ACCOUNTANT ghi nhận/sửa/xóa
  paymentWrite: ["ADMIN", "ACCOUNTANT"] as Role[],
  // Lương GV & Báo cáo tài chính: chỉ ADMIN/ACCOUNTANT xem
  financeView: ["ADMIN", "ACCOUNTANT"] as Role[],
};
