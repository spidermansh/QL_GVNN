import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { createStudent } from "@/app/actions/students";
import { StudentForm } from "../student-form";

export const dynamic = "force-dynamic";

export default async function NewStudentPage() {
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.studentWrite)) redirect("/hoc-vien");

  const classes = await prisma.class.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Thêm học viên</h2>
      <p className="text-sm text-slate-500">
        Mã học viên sẽ được tự sinh theo thứ tự (HV###).
      </p>
      <StudentForm
        action={createStudent}
        submitLabel="Tạo học viên"
        gradeOptions={classes.map((c) => c.name)}
      />
    </div>
  );
}
