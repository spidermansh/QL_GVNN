import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getTeacherMonthlyStats } from "@/lib/queries";
import {
  deleteTeacher,
  toggleTeacherActive,
  upsertRate,
  deleteRate,
} from "@/app/actions/teachers";
import { formatVND, formatHours } from "@/lib/format";
import { ConfirmSubmit } from "@/components/confirm-submit";

export const dynamic = "force-dynamic";

export default async function TeacherDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tid = Number(id);

  const teacher = await prisma.teacher.findUnique({
    where: { id: tid },
    include: { rates: { orderBy: { year: "asc" } } },
  });
  if (!teacher) notFound();

  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.teacherWrite);

  const monthly = await getTeacherMonthlyStats(tid);
  const totalHours = monthly.reduce((s, m) => s + m.gioDay, 0);
  const totalSalary = monthly.reduce((s, m) => s + m.luong, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/giao-vien"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Danh sách giáo viên
          </Link>
          <h2 className="mt-1 text-2xl font-bold text-slate-800">
            {teacher.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {teacher.active ? "Đang dạy" : "Ngừng dạy"}
            {teacher.note ? ` · ${teacher.note}` : ""}
          </p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Link
              href={`/giao-vien/${tid}/sua`}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              Sửa
            </Link>
            <form action={toggleTeacherActive}>
              <input type="hidden" name="id" value={tid} />
              <button
                type="submit"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
              >
                {teacher.active ? "Tắt hoạt động" : "Bật hoạt động"}
              </button>
            </form>
            <ConfirmSubmit
              action={deleteTeacher}
              hiddenFields={{ id: tid }}
              confirmMessage={`Xóa giáo viên "${teacher.name}"? Nếu còn buổi học sẽ chỉ chuyển sang ngừng dạy.`}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tổng giờ dạy</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {formatHours(totalHours)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tổng lương đã trả</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {formatVND(totalSalary)}
          </p>
        </div>
      </div>

      {/* Đơn giá theo năm */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-slate-800">
          Đơn giá theo năm
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Năm</th>
                <th className="px-4 py-2 text-right font-medium">
                  Đơn giá/giờ
                </th>
                {canWrite && <th className="px-4 py-2 font-medium">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacher.rates.length === 0 && (
                <tr>
                  <td
                    colSpan={canWrite ? 3 : 2}
                    className="px-4 py-4 text-center text-slate-400"
                  >
                    Chưa có đơn giá.
                  </td>
                </tr>
              )}
              {teacher.rates.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2 text-slate-700">{r.year}</td>
                  <td className="px-4 py-2 text-right text-slate-700">
                    {formatVND(r.ratePerHour)}
                  </td>
                  {canWrite && (
                    <td className="px-4 py-2">
                      <ConfirmSubmit
                        action={deleteRate}
                        hiddenFields={{ rateId: r.id, teacherId: tid }}
                        confirmMessage={`Xóa đơn giá năm ${r.year}?`}
                        label="Xóa"
                        className="text-sm text-red-600 hover:underline"
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {canWrite && (
            <form
              action={upsertRate}
              className="flex items-end gap-3 border-t border-slate-200 p-4"
            >
              <input type="hidden" name="teacherId" value={tid} />
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-slate-600">Năm</span>
                <input
                  name="year"
                  type="number"
                  required
                  defaultValue={2026}
                  className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-slate-600">Đơn giá/giờ (VND)</span>
                <input
                  name="ratePerHour"
                  type="number"
                  required
                  min={0}
                  step={1000}
                  className="w-44 rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Lưu đơn giá
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Giờ dạy & lương theo tháng */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-slate-800">
          Giờ dạy & lương theo tháng
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Tháng</th>
                <th className="px-4 py-2 text-right font-medium">Giờ dạy</th>
                <th className="px-4 py-2 text-right font-medium">Đơn giá/giờ</th>
                <th className="px-4 py-2 text-right font-medium">Lương</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthly.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-4 text-center text-slate-400">
                    Chưa có buổi dạy.
                  </td>
                </tr>
              )}
              {monthly.map((m) => (
                <tr key={`${m.year}-${m.month}`}>
                  <td className="px-4 py-2 text-slate-700">
                    {String(m.month).padStart(2, "0")}/{m.year}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-600">
                    {formatHours(m.gioDay)}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-600">
                    {m.ratePerHour ? formatVND(m.ratePerHour) : "—"}
                  </td>
                  <td className="px-4 py-2 text-right font-medium text-slate-700">
                    {formatVND(m.luong)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
