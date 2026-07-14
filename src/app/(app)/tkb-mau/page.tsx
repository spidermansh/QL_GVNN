import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { PageHeader } from "@/components/ui/page-header";
import { TkbManager } from "./tkb-manager";
import { currentWeek } from "@/lib/queries";

export const dynamic = "force-dynamic";

const DOW_LABEL: Record<number, string> = {
  0: "Chủ nhật",
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
};

export default async function TkbMauPage({
  searchParams,
}: {
  searchParams: Promise<{ toast?: string }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.sessionWrite);

  const [templates, teachers, students, classes] = await Promise.all([
    prisma.scheduleTemplate.findMany({
      orderBy: [{ active: "desc" }, { dayOfWeek: "asc" }, { startTime: "asc" }],
      include: {
        teacher: { select: { name: true } },
        student: { select: { displayKey: true, code: true } },
        class: { select: { name: true } },
      },
    }),
    prisma.teacher.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      orderBy: { displayKey: "asc" },
      select: { id: true, displayKey: true, code: true },
    }),
    prisma.class.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const rows = templates.map((t) => ({
    id: t.id,
    teacherName: t.teacher.name,
    target: t.student
      ? `${t.student.displayKey} [${t.student.code}]`
      : t.class
        ? `Lớp: ${t.class.name}`
        : "—",
    dayLabel: DOW_LABEL[t.dayOfWeek] ?? "?",
    startTime: t.startTime,
    durationMin: t.durationMin,
    grade: t.grade,
    active: t.active,
    studentId: t.studentId,
    classId: t.classId,
    teacherId: t.teacherId,
    dayOfWeek: t.dayOfWeek,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="TKB mẫu"
        subtitle="Khung lịch cố định hàng tuần — dùng để tự sinh buổi học theo khoảng tuần."
      />
      <TkbManager
        rows={rows}
        canWrite={canWrite}
        currentWeek={currentWeek()}
        toast={sp.toast ?? null}
        teacherOptions={teachers.map((t) => ({
          value: String(t.id),
          label: t.name,
        }))}
        studentOptions={students.map((s) => ({
          value: String(s.id),
          label: `${s.displayKey} [${s.code}]`,
        }))}
        classOptions={classes.map((c) => ({
          value: String(c.id),
          label: c.name,
        }))}
      />
    </div>
  );
}
