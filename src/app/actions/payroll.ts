"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { checkRole, PERMISSIONS } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";

/**
 * B3: Chốt lương tháng cho 1 GV — set paid=true cho mọi buổi của GV trong
 * (month, year). Khi paid=true, updateSession/deleteSession bị chặn.
 * RBAC = financeView (ADMIN/ACCOUNTANT).
 */
export async function chotLuong(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.financeView);
  if (!user) return;

  const teacherId = Number(formData.get("teacherId"));
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));
  if (!teacherId || !month || !year) return;

  const res = await prisma.session.updateMany({
    where: { teacherId, month, year },
    data: { paid: true },
  });
  await writeAudit("Session", null, "UPDATE", {
    action: "chot-luong",
    teacherId,
    month,
    year,
    count: res.count,
  });

  revalidatePath(`/luong-gv/${teacherId}/phieu`);
  revalidatePath("/luong-gv");
  const msg = `Đã chốt lương ${res.count} buổi tháng ${month}/${year}`;
  redirect(
    `/luong-gv/${teacherId}/phieu?month=${month}&year=${year}&toast=${encodeURIComponent(msg)}`,
  );
}

/** Mở khóa lương tháng (set paid=false) — phòng khi cần sửa lại. */
export async function moKhoaLuong(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.financeView);
  if (!user) return;

  const teacherId = Number(formData.get("teacherId"));
  const month = Number(formData.get("month"));
  const year = Number(formData.get("year"));
  if (!teacherId || !month || !year) return;

  const res = await prisma.session.updateMany({
    where: { teacherId, month, year },
    data: { paid: false },
  });
  await writeAudit("Session", null, "UPDATE", {
    action: "mo-khoa-luong",
    teacherId,
    month,
    year,
    count: res.count,
  });

  revalidatePath(`/luong-gv/${teacherId}/phieu`);
  const msg = `Đã mở khóa ${res.count} buổi tháng ${month}/${year}`;
  redirect(
    `/luong-gv/${teacherId}/phieu?month=${month}&year=${year}&toast=${encodeURIComponent(msg)}`,
  );
}
