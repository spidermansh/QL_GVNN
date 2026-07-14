import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { createSession } from "@/app/actions/sessions";
import { SessionForm } from "../session-form";

export const dynamic = "force-dynamic";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; teacherId?: string; saved?: string }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.sessionWrite)) redirect("/buoi-hoc");

  const [teachers, students, classes] = await Promise.all([
    prisma.teacher.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      orderBy: { displayKey: "asc" },
      select: { id: true, displayKey: true, code: true },
    }),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Thêm buổi học</h2>
      <p className="text-sm text-slate-500">
        Tuần và thứ được tính tự động theo ngày. Bật &quot;nhập theo ngày&quot;
        để nhập liên tiếp nhiều buổi.
      </p>
      <SessionForm
        action={createSession}
        submitLabel="Lưu buổi học"
        allowDaily
        savedNotice={sp.saved === "1"}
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
          date: sp.date ?? "",
          teacherId: sp.teacherId ? Number(sp.teacherId) : undefined,
        }}
      />
    </div>
  );
}
