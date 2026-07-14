"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole, checkRole, PERMISSIONS, ForbiddenError, UnauthenticatedError } from "@/lib/rbac";
import { nextStudentCode } from "@/lib/queries";
import { writeAudit } from "@/lib/audit";

export interface StudentFormState {
  error?: string;
  ok?: boolean;
}

function parseStudentForm(formData: FormData) {
  const nameVi = String(formData.get("nameVi") || "").trim() || null;
  const nameEn = String(formData.get("nameEn") || "").trim() || null;
  let displayKey = String(formData.get("displayKey") || "").trim();
  if (!displayKey) {
    displayKey = [nameVi, nameEn].filter(Boolean).join(" - ") || "(chưa đặt tên)";
  }
  const grade = String(formData.get("grade") || "").trim() || null;
  const zaloGroup = String(formData.get("zaloGroup") || "").trim() || null;
  const status = String(formData.get("status") || "ACTIVE");
  return { nameVi, nameEn, displayKey, grade, zaloGroup, status };
}

async function resolveClassId(grade: string | null): Promise<number | null> {
  if (!grade) return null;
  const cls = await prisma.class.upsert({
    where: { name: grade },
    update: {},
    create: { name: grade },
  });
  return cls.id;
}

export async function createStudent(
  _prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  try {
    await requireRole(PERMISSIONS.studentWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const data = parseStudentForm(formData);
  const code = await nextStudentCode();
  const classId = await resolveClassId(data.grade);
  const created = await prisma.student.create({
    data: {
      code,
      nameVi: data.nameVi,
      nameEn: data.nameEn,
      displayKey: data.displayKey,
      grade: data.grade,
      classId,
      zaloGroup: data.zaloGroup,
      status: data.status,
    },
  });
  await writeAudit("Student", created.id, "CREATE", { code, displayKey: data.displayKey });
  revalidatePath("/hoc-vien");
  redirect("/hoc-vien");
}

export async function updateStudent(
  _prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  try {
    await requireRole(PERMISSIONS.studentWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const id = Number(formData.get("id"));
  if (!id) return { error: "Thiếu mã học viên." };
  const data = parseStudentForm(formData);
  const classId = await resolveClassId(data.grade);
  await prisma.student.update({
    where: { id },
    data: {
      nameVi: data.nameVi,
      nameEn: data.nameEn,
      displayKey: data.displayKey,
      grade: data.grade,
      classId,
      zaloGroup: data.zaloGroup,
      status: data.status,
    },
  });
  await writeAudit("Student", id, "UPDATE", { displayKey: data.displayKey, status: data.status });
  revalidatePath("/hoc-vien");
  revalidatePath(`/hoc-vien/${id}`);
  redirect(`/hoc-vien/${id}`);
}

export async function deleteStudent(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.studentWrite);
  if (!user) return; // A7: không đủ quyền -> bỏ qua, không ném lỗi trần
  const id = Number(formData.get("id"));
  if (!id) return;
  // Xóa HV kéo theo Payment & SessionStudent (onDelete: Cascade trong schema).
  await prisma.student.delete({ where: { id } });
  await writeAudit("Student", id, "DELETE");
  revalidatePath("/hoc-vien");
  redirect("/hoc-vien");
}

function authMessage(e: unknown): string {
  if (e instanceof ForbiddenError || e instanceof UnauthenticatedError) {
    return e.message;
  }
  throw e;
}
