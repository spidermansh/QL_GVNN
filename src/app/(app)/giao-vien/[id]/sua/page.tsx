import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { updateTeacher } from "@/app/actions/teachers";
import { TeacherForm } from "../../teacher-form";

export const dynamic = "force-dynamic";

export default async function EditTeacherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.teacherWrite)) redirect(`/giao-vien/${id}`);

  const teacher = await prisma.teacher.findUnique({
    where: { id: Number(id) },
  });
  if (!teacher) notFound();

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">
        Sửa giáo viên — {teacher.name}
      </h2>
      <TeacherForm
        action={updateTeacher}
        submitLabel="Lưu thay đổi"
        initial={{
          id: teacher.id,
          name: teacher.name,
          note: teacher.note,
          active: teacher.active,
        }}
      />
    </div>
  );
}
