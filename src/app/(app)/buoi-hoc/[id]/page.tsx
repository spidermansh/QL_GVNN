import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { updateSession, deleteSession } from "@/app/actions/sessions";
import { SessionForm } from "../session-form";
import { ConfirmSubmit } from "@/components/confirm-submit";

export const dynamic = "force-dynamic";

function toDateInput(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function EditSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sid = Number(id);
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.sessionWrite)) redirect("/buoi-hoc");

  const session = await prisma.session.findUnique({
    where: { id: sid },
    include: {
      students: {
        select: { studentId: true, attended: true, score: true },
      },
    },
  });
  if (!session) notFound();

  const [teachers, students, classes] = await Promise.all([
    prisma.teacher.findMany({ orderBy: { name: "asc" } }),
    prisma.student.findMany({
      orderBy: { displayKey: "asc" },
      select: { id: true, displayKey: true, code: true },
    }),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Sửa buổi học</h2>
        <ConfirmSubmit
          action={deleteSession}
          hiddenFields={{ id: sid }}
          confirmMessage="Xóa buổi học này? Số dư học viên & lương giáo viên sẽ cập nhật lại. Không thể hoàn tác."
        />
      </div>
      <SessionForm
        action={updateSession}
        submitLabel="Lưu thay đổi"
        teacherOptions={teachers.map((t) => ({
          value: String(t.id),
          label: t.name,
        }))}
        studentOptions={students.map((s) => ({
          value: String(s.id),
          label: `${s.displayKey} [${s.code}]`,
        }))}
        gradeOptions={classes.map((c) => c.name)}
        initial={{
          id: session.id,
          date: toDateInput(session.date),
          teacherId: session.teacherId,
          grade: session.grade,
          startTime: session.startTime,
          endTime: session.endTime,
          students: session.students,
        }}
      />
    </div>
  );
}
