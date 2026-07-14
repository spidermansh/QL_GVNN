"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  requireRole,
  checkRole,
  PERMISSIONS,
  ForbiddenError,
  UnauthenticatedError,
} from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";

export interface TeacherFormState {
  error?: string;
}

function authMessage(e: unknown): string {
  if (e instanceof ForbiddenError || e instanceof UnauthenticatedError) {
    return e.message;
  }
  throw e;
}

export async function createTeacher(
  _prev: TeacherFormState,
  formData: FormData,
): Promise<TeacherFormState> {
  try {
    await requireRole(PERMISSIONS.teacherWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Vui lòng nhập tên giáo viên." };
  const note = String(formData.get("note") || "").trim() || null;
  const active = formData.get("active") === "on";

  const existing = await prisma.teacher.findUnique({ where: { name } });
  if (existing) return { error: "Tên giáo viên đã tồn tại." };

  const t = await prisma.teacher.create({ data: { name, note, active } });
  await writeAudit("Teacher", t.id, "CREATE", { name });
  revalidatePath("/giao-vien");
  redirect(`/giao-vien/${t.id}`);
}

export async function updateTeacher(
  _prev: TeacherFormState,
  formData: FormData,
): Promise<TeacherFormState> {
  try {
    await requireRole(PERMISSIONS.teacherWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const id = Number(formData.get("id"));
  if (!id) return { error: "Thiếu mã giáo viên." };
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Vui lòng nhập tên giáo viên." };
  const note = String(formData.get("note") || "").trim() || null;
  const active = formData.get("active") === "on";

  const dup = await prisma.teacher.findFirst({
    where: { name, id: { not: id } },
  });
  if (dup) return { error: "Tên giáo viên đã tồn tại." };

  await prisma.teacher.update({
    where: { id },
    data: { name, note, active },
  });
  await writeAudit("Teacher", id, "UPDATE", { name, active });
  revalidatePath("/giao-vien");
  revalidatePath(`/giao-vien/${id}`);
  redirect(`/giao-vien/${id}`);
}

export async function toggleTeacherActive(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.teacherWrite);
  if (!user) return; // A7: không đủ quyền -> bỏ qua âm thầm, không ném lỗi trần
  const id = Number(formData.get("id"));
  if (!id) return;
  const t = await prisma.teacher.findUnique({ where: { id } });
  if (!t) return;
  await prisma.teacher.update({
    where: { id },
    data: { active: !t.active },
  });
  await writeAudit("Teacher", id, "UPDATE", { active: !t.active });
  revalidatePath("/giao-vien");
  revalidatePath(`/giao-vien/${id}`);
}

export async function deleteTeacher(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.teacherWrite);
  if (!user) return;
  const id = Number(formData.get("id"));
  if (!id) return;
  const sessionCount = await prisma.session.count({
    where: { teacherId: id },
  });
  if (sessionCount > 0) {
    // Không xóa GV còn buổi học — chỉ tắt active để tránh mất dữ liệu buổi.
    await prisma.teacher.update({ where: { id }, data: { active: false } });
    await writeAudit("Teacher", id, "UPDATE", { active: false, reason: "has-sessions" });
    revalidatePath("/giao-vien");
    redirect("/giao-vien?msg=teacher-has-sessions");
  }
  await prisma.teacher.delete({ where: { id } });
  await writeAudit("Teacher", id, "DELETE");
  revalidatePath("/giao-vien");
  redirect("/giao-vien");
}

// ---- Đơn giá theo năm (TeacherRate) ----
export async function upsertRate(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.teacherWrite);
  if (!user) return;
  const teacherId = Number(formData.get("teacherId"));
  const year = Number(formData.get("year"));
  const ratePerHour = Math.round(Number(formData.get("ratePerHour")));
  if (!teacherId || !year || !Number.isFinite(ratePerHour)) return;

  await prisma.teacherRate.upsert({
    where: { teacherId_year: { teacherId, year } },
    update: { ratePerHour },
    create: { teacherId, year, ratePerHour },
  });
  await writeAudit("TeacherRate", teacherId, "UPDATE", { year, ratePerHour });
  revalidatePath(`/giao-vien/${teacherId}`);
}

export async function deleteRate(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.teacherWrite);
  if (!user) return;
  const id = Number(formData.get("rateId"));
  const teacherId = Number(formData.get("teacherId"));
  if (!id) return;
  await prisma.teacherRate.delete({ where: { id } });
  await writeAudit("TeacherRate", teacherId, "DELETE", { rateId: id });
  revalidatePath(`/giao-vien/${teacherId}`);
}
