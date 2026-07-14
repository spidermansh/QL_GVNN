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
import {
  generateSessions,
  sessionKey,
  type ResolvedTemplate,
} from "@/lib/schedule-gen";
import { writeAudit } from "@/lib/audit";

export interface TemplateFormState {
  error?: string;
}

function authMessage(e: unknown): string {
  if (e instanceof ForbiddenError || e instanceof UnauthenticatedError) {
    return e.message;
  }
  throw e;
}

interface ParsedTemplate {
  studentId: number | null;
  classId: number | null;
  teacherId: number;
  dayOfWeek: number;
  startTime: string;
  durationMin: number;
  grade: string | null;
}

function parseTemplateForm(
  formData: FormData,
): ParsedTemplate | { error: string } {
  const teacherId = Number(formData.get("teacherId"));
  if (!teacherId) return { error: "Vui lòng chọn giáo viên." };

  const studentId = Number(formData.get("studentId")) || null;
  const classId = Number(formData.get("classId")) || null;
  if (!studentId && !classId) {
    return { error: "Chọn học viên hoặc lớp cho khung lịch." };
  }

  const dayOfWeek = Number(formData.get("dayOfWeek"));
  if (Number.isNaN(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
    return { error: "Thứ trong tuần không hợp lệ." };
  }

  const startTime = String(formData.get("startTime") || "").trim();
  if (!/^\d{1,2}:\d{2}$/.test(startTime)) {
    return { error: "Giờ bắt đầu không hợp lệ (HH:mm)." };
  }

  const durationMin = Number(formData.get("durationMin")) || 30;
  if (durationMin <= 0) {
    return { error: "Thời lượng phải lớn hơn 0." };
  }

  const grade = String(formData.get("grade") || "").trim() || null;

  return { studentId, classId, teacherId, dayOfWeek, startTime, durationMin, grade };
}

export async function createTemplate(
  _prev: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  try {
    await requireRole(PERMISSIONS.sessionWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const parsed = parseTemplateForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const created = await prisma.scheduleTemplate.create({ data: { ...parsed, active: true } });
  await writeAudit("ScheduleTemplate", created.id, "CREATE", { teacherId: parsed.teacherId });
  revalidatePath("/tkb-mau");
  redirect("/tkb-mau?toast=" + encodeURIComponent("Đã tạo khung lịch mẫu"));
}

export async function updateTemplate(
  _prev: TemplateFormState,
  formData: FormData,
): Promise<TemplateFormState> {
  try {
    await requireRole(PERMISSIONS.sessionWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const id = Number(formData.get("id"));
  if (!id) return { error: "Thiếu mã khung lịch." };
  const parsed = parseTemplateForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  await prisma.scheduleTemplate.update({ where: { id }, data: parsed });
  await writeAudit("ScheduleTemplate", id, "UPDATE", { teacherId: parsed.teacherId });
  revalidatePath("/tkb-mau");
  redirect("/tkb-mau?toast=" + encodeURIComponent("Đã lưu khung lịch mẫu"));
}

export async function deleteTemplate(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.sessionWrite);
  if (!user) return;
  const id = Number(formData.get("id"));
  if (!id) return;
  await prisma.scheduleTemplate.delete({ where: { id } });
  await writeAudit("ScheduleTemplate", id, "DELETE");
  revalidatePath("/tkb-mau");
}

export async function toggleTemplate(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.sessionWrite);
  if (!user) return;
  const id = Number(formData.get("id"));
  if (!id) return;
  const t = await prisma.scheduleTemplate.findUnique({ where: { id } });
  if (!t) return;
  await prisma.scheduleTemplate.update({
    where: { id },
    data: { active: !t.active },
  });
  revalidatePath("/tkb-mau");
}

/**
 * Sinh buổi học cho khoảng tuần [fromWeek, toWeek] từ các template đang active.
 * - Resolve HV: template gắn HV -> [HV đó]; gắn lớp -> tất cả HV ACTIVE của lớp.
 * - Chống trùng theo (ngày + giờ + GV) so với Session đã có + nội bộ.
 * Redirect kèm kết quả (đã tạo / bỏ qua) để hiển thị toast.
 */
export async function generateFromTemplates(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.sessionWrite);
  if (!user) return;

  const fromWeek = Number(formData.get("fromWeek"));
  const toWeek = Number(formData.get("toWeek"));
  const redirectTo = String(formData.get("redirectTo") || "/tkb-mau");
  if (!fromWeek || !toWeek) return;

  const templates = await prisma.scheduleTemplate.findMany({
    where: { active: true },
    select: {
      id: true,
      teacherId: true,
      dayOfWeek: true,
      startTime: true,
      durationMin: true,
      grade: true,
      studentId: true,
      classId: true,
    },
  });

  // Resolve HV cho template gắn lớp.
  const classIds = [
    ...new Set(templates.filter((t) => t.classId).map((t) => t.classId!)),
  ];
  const classStudents = classIds.length
    ? await prisma.student.findMany({
        where: { classId: { in: classIds }, status: "ACTIVE" },
        select: { id: true, classId: true },
      })
    : [];
  const byClass = new Map<number, number[]>();
  for (const s of classStudents) {
    if (s.classId == null) continue;
    const arr = byClass.get(s.classId) ?? [];
    arr.push(s.id);
    byClass.set(s.classId, arr);
  }

  const resolved: ResolvedTemplate[] = templates.map((t) => ({
    id: t.id,
    teacherId: t.teacherId,
    dayOfWeek: t.dayOfWeek,
    startTime: t.startTime,
    durationMin: t.durationMin,
    grade: t.grade,
    studentIds: t.studentId
      ? [t.studentId]
      : t.classId
        ? (byClass.get(t.classId) ?? [])
        : [],
  }));

  // Tập khóa buổi đã tồn tại trong khoảng tuần (chống trùng).
  const lo = Math.min(fromWeek, toWeek);
  const hi = Math.max(fromWeek, toWeek);
  const existing = await prisma.session.findMany({
    where: { week: { gte: lo, lte: hi } },
    select: { date: true, startTime: true, teacherId: true },
  });
  const existingKeys = new Set<string>();
  for (const s of existing) {
    if (s.startTime) {
      existingKeys.add(sessionKey(s.date, s.startTime, s.teacherId));
    }
  }

  const { toCreate, skipped } = generateSessions(
    resolved,
    fromWeek,
    toWeek,
    existingKeys,
  );

  // Ghi DB: mỗi buổi + SessionStudent.
  for (const g of toCreate) {
    await prisma.session.create({
      data: {
        date: g.date,
        week: g.week,
        dayOfWeek: g.dayOfWeek,
        month: g.month,
        year: g.year,
        teacherId: g.teacherId,
        grade: g.grade,
        startTime: g.startTime,
        endTime: g.endTime,
        durationMin: g.durationMin,
        hourForStudent: g.hourForStudent,
        hourForTeacher: g.hourForTeacher,
        students: {
          create: g.studentIds.map((sid) => ({ studentId: sid })),
        },
      },
    });
  }

  revalidatePath("/lich-hoc");
  revalidatePath("/buoi-hoc");
  await writeAudit("Session", null, "CREATE", {
    action: "generate-from-templates",
    fromWeek,
    toWeek,
    created: toCreate.length,
    skipped,
  });
  const msg = `Đã sinh ${toCreate.length} buổi, bỏ qua ${skipped} khung trùng/rỗng`;
  const sep = redirectTo.includes("?") ? "&" : "?";
  redirect(`${redirectTo}${sep}toast=${encodeURIComponent(msg)}`);
}

