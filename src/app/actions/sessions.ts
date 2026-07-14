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
  weekNumber,
  dayOfWeekEn,
  durationMinutes,
  hoursFromMinutes,
  normalizeTime,
  DEFAULT_SESSION_HOURS,
} from "@/lib/datetime";
import { writeAudit } from "@/lib/audit";

export interface SessionFormState {
  error?: string;
}

function authMessage(e: unknown): string {
  if (e instanceof ForbiddenError || e instanceof UnauthenticatedError) {
    return e.message;
  }
  throw e;
}

interface ParsedStudent {
  studentId: number;
  attended: boolean;
  score: string | null;
}

interface ParsedSession {
  date: Date;
  teacherId: number;
  grade: string | null;
  startTime: string | null;
  endTime: string | null;
  durationMin: number;
  hourForStudent: number;
  hourForTeacher: number;
  students: ParsedStudent[];
  error?: string;
}

function parseSessionForm(formData: FormData): ParsedSession | { error: string } {
  const dateStr = String(formData.get("date") || "").trim();
  const date = dateStr ? new Date(dateStr + "T00:00:00") : null;
  if (!date || Number.isNaN(date.getTime())) {
    return { error: "Vui lòng chọn ngày hợp lệ." };
  }
  const teacherId = Number(formData.get("teacherId"));
  if (!teacherId) return { error: "Vui lòng chọn giáo viên." };

  const grade = String(formData.get("grade") || "").trim() || null;
  const startTime = normalizeTime(String(formData.get("startTime") || ""));
  const endTime = normalizeTime(String(formData.get("endTime") || ""));

  // Nếu nhập cả 2 mốc giờ: bắt buộc kết thúc > bắt đầu (không âm thầm 0.5).
  let durationMin: number;
  let hour: number;
  if (startTime && endTime) {
    durationMin = durationMinutes(startTime, endTime);
    if (durationMin <= 0) {
      return {
        error: "Giờ kết thúc phải sau giờ bắt đầu.",
      };
    }
    hour = hoursFromMinutes(durationMin);
  } else if (startTime || endTime) {
    return {
      error: "Vui lòng nhập đủ cả giờ bắt đầu và kết thúc, hoặc để trống cả hai.",
    };
  } else {
    // Không nhập giờ: dùng mặc định 1 buổi 30' = 0.5h.
    durationMin = 0;
    hour = DEFAULT_SESSION_HOURS;
  }

  const students: ParsedStudent[] = [];
  const seen = new Set<number>();
  for (let i = 1; i <= 3; i++) {
    const sid = Number(formData.get(`studentId${i}`));
    if (!sid) continue;
    if (seen.has(sid)) continue;
    seen.add(sid);
    students.push({
      studentId: sid,
      attended: formData.get(`attended${i}`) === "on",
      score: String(formData.get(`score${i}`) || "").trim() || null,
    });
  }
  if (students.length === 0) {
    return { error: "Vui lòng chọn ít nhất 1 học viên." };
  }

  return {
    date,
    teacherId,
    grade,
    startTime,
    endTime,
    durationMin,
    hourForStudent: hour,
    hourForTeacher: hour,
    students,
  };
}

export async function createSession(
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  try {
    await requireRole(PERMISSIONS.sessionWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const parsed = parseSessionForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const created = await prisma.session.create({
    data: {
      date: parsed.date,
      week: weekNumber(parsed.date),
      dayOfWeek: dayOfWeekEn(parsed.date),
      month: parsed.date.getMonth() + 1,
      year: parsed.date.getFullYear(),
      teacherId: parsed.teacherId,
      grade: parsed.grade,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      durationMin: parsed.durationMin || null,
      hourForStudent: parsed.hourForStudent,
      hourForTeacher: parsed.hourForTeacher,
      students: {
        create: parsed.students.map((s) => ({
          studentId: s.studentId,
          attended: s.attended,
          score: s.score,
        })),
      },
    },
  });
  await writeAudit("Session", created.id, "CREATE", {
    teacherId: parsed.teacherId,
    date: parsed.date,
  });
  revalidatePath("/buoi-hoc");

  // Chế độ nhập theo ngày: giữ lại ngày + GV để nhập buổi kế tiếp.
  const keepDaily = formData.get("keepDaily") === "on";
  if (keepDaily) {
    const d = String(formData.get("date") || "");
    redirect(
      `/buoi-hoc/moi?date=${encodeURIComponent(d)}&teacherId=${parsed.teacherId}&saved=1`,
    );
  }
  redirect("/buoi-hoc");
}

export async function updateSession(
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  try {
    await requireRole(PERMISSIONS.sessionWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const id = Number(formData.get("id"));
  if (!id) return { error: "Thiếu mã buổi học." };

  // B3: chặn sửa buổi đã chốt lương (paid=true).
  const current = await prisma.session.findUnique({
    where: { id },
    select: { paid: true },
  });
  if (current?.paid) {
    return { error: "Buổi này đã chốt lương, không thể sửa." };
  }

  const parsed = parseSessionForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  // A5: đồng bộ SessionStudent theo studentId thay vì xóa sạch rồi tạo lại.
  // - HV còn trong form: cập nhật attended/score (giữ nguyên record → không mất lịch sử).
  // - HV bị bỏ khỏi form: xóa.
  const existing = await prisma.sessionStudent.findMany({
    where: { sessionId: id },
    select: { studentId: true },
  });
  const parsedIds = new Set(parsed.students.map((s) => s.studentId));
  const toDelete = existing
    .filter((e) => !parsedIds.has(e.studentId))
    .map((e) => e.studentId);

  await prisma.$transaction([
    prisma.session.update({
      where: { id },
      data: {
        date: parsed.date,
        week: weekNumber(parsed.date),
        dayOfWeek: dayOfWeekEn(parsed.date),
        month: parsed.date.getMonth() + 1,
        year: parsed.date.getFullYear(),
        teacherId: parsed.teacherId,
        grade: parsed.grade,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        durationMin: parsed.durationMin || null,
        hourForStudent: parsed.hourForStudent,
        hourForTeacher: parsed.hourForTeacher,
      },
    }),
    ...(toDelete.length
      ? [
          prisma.sessionStudent.deleteMany({
            where: { sessionId: id, studentId: { in: toDelete } },
          }),
        ]
      : []),
    ...parsed.students.map((s) =>
      prisma.sessionStudent.upsert({
        where: { sessionId_studentId: { sessionId: id, studentId: s.studentId } },
        update: { attended: s.attended, score: s.score },
        create: {
          sessionId: id,
          studentId: s.studentId,
          attended: s.attended,
          score: s.score,
        },
      }),
    ),
  ]);
  await writeAudit("Session", id, "UPDATE", { teacherId: parsed.teacherId });
  revalidatePath("/buoi-hoc");
  revalidatePath(`/buoi-hoc/${id}`);
  redirect("/buoi-hoc");
}

export async function deleteSession(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.sessionWrite);
  if (!user) return; // A7: không đủ quyền -> bỏ qua, không ném lỗi trần
  const id = Number(formData.get("id"));
  if (!id) return;
  // B3: chặn xóa buổi đã chốt lương.
  const current = await prisma.session.findUnique({
    where: { id },
    select: { paid: true },
  });
  if (current?.paid) return; // đã chốt lương -> không xóa
  await prisma.session.delete({ where: { id } });
  await writeAudit("Session", id, "DELETE");
  revalidatePath("/buoi-hoc");
  redirect("/buoi-hoc");
}

/**
 * B2: Điểm danh hàng loạt. Form gửi các trường theo từng SessionStudent:
 *   att_<ssId> = "on" (nếu có mặt), score_<ssId> = "<điểm>".
 * Chỉ cập nhật các SessionStudent id được liệt kê trong "ids" (CSV).
 * Cập nhật trong 1 transaction. Số dư HV & lương GV tự cập nhật (tính runtime).
 */
export async function batchAttendance(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.sessionWrite);
  if (!user) return;

  const idsRaw = String(formData.get("ids") || "").trim();
  if (!idsRaw) return;
  const ids = idsRaw
    .split(",")
    .map((x) => Number(x))
    .filter((x) => Number.isFinite(x) && x > 0);
  if (ids.length === 0) return;

  const redirectTo = String(formData.get("redirectTo") || "/diem-danh");

  const updates = ids.map((ssId) => {
    const attended = formData.get(`att_${ssId}`) === "on";
    const score = String(formData.get(`score_${ssId}`) || "").trim() || null;
    return prisma.sessionStudent.update({
      where: { id: ssId },
      data: { attended, score },
    });
  });

  await prisma.$transaction(updates);
  revalidatePath("/diem-danh");
  revalidatePath("/buoi-hoc");

  const sep = redirectTo.includes("?") ? "&" : "?";
  redirect(
    `${redirectTo}${sep}toast=${encodeURIComponent(`Đã lưu điểm danh ${ids.length} lượt`)}`,
  );
}
