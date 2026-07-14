import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { updateStudent } from "@/app/actions/students";
import { StudentForm } from "../../student-form";

export const dynamic = "force-dynamic";

export default async function EditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.studentWrite)) redirect(`/hoc-vien/${id}`);

  const student = await prisma.student.findUnique({
    where: { id: Number(id) },
  });
  if (!student) notFound();

  const classes = await prisma.class.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">
        Sửa học viên — {student.code}
      </h2>
      <StudentForm
        action={updateStudent}
        submitLabel="Lưu thay đổi"
        gradeOptions={classes.map((c) => c.name)}
        initial={{
          id: student.id,
          nameVi: student.nameVi,
          nameEn: student.nameEn,
          displayKey: student.displayKey,
          grade: student.grade,
          zaloGroup: student.zaloGroup,
          status: student.status,
        }}
      />
    </div>
  );
}
