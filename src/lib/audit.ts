// B4: Helper ghi Audit trail. Import Prisma nhưng KHÔNG chứa công thức nghiệp vụ.
import { prisma } from "./prisma";
import { getCurrentUser } from "./auth";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

export type AuditEntity =
  | "Student"
  | "Teacher"
  | "Session"
  | "Payment"
  | "TeacherRate"
  | "ScheduleTemplate";

/**
 * Ghi 1 dòng audit log. Lấy user hiện tại (nếu có) để lưu userId + userName.
 * changes: object bất kỳ, sẽ JSON.stringify. Lỗi ghi log KHÔNG được làm hỏng
 * thao tác chính -> nuốt lỗi (chỉ console).
 */
export async function writeAudit(
  entity: AuditEntity,
  entityId: number | null,
  action: AuditAction,
  changes?: unknown,
): Promise<void> {
  try {
    const user = await getCurrentUser();
    await prisma.auditLog.create({
      data: {
        entity,
        entityId: entityId ?? undefined,
        action,
        userId: user?.userId ?? undefined,
        userName: user?.name ?? undefined,
        changes: changes ? JSON.stringify(changes) : undefined,
      },
    });
  } catch (e) {
    console.error("[audit] ghi log thất bại:", e);
  }
}
