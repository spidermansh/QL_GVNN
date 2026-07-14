import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { createTeacher } from "@/app/actions/teachers";
import { TeacherForm } from "../teacher-form";

export const dynamic = "force-dynamic";

export default async function NewTeacherPage() {
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.teacherWrite)) redirect("/giao-vien");

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Thêm giáo viên</h2>
      <p className="text-sm text-slate-500">
        Sau khi tạo, vào trang chi tiết để thêm đơn giá theo năm.
      </p>
      <TeacherForm action={createTeacher} submitLabel="Tạo giáo viên" />
    </div>
  );
}
