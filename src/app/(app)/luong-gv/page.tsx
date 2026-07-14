import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getPayroll, getPayrollMonthlyTotals } from "@/lib/queries";
import { formatVND, formatHours, formatMonth } from "@/lib/format";

export const dynamic = "force-dynamic";

interface SP {
  month?: string;
  year?: string;
}

export default async function SalaryPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const user = await getCurrentUser();
  // Chỉ ADMIN/ACCOUNTANT xem trang lương.
  if (!can(user?.role, PERMISSIONS.financeView)) redirect("/");

  const sp = await searchParams;
  const now = new Date();
  const month = sp.month ? Number(sp.month) : now.getMonth() + 1;
  const year = sp.year ? Number(sp.year) : now.getFullYear();

  const [payroll, monthly] = await Promise.all([
    getPayroll(month, year),
    getPayrollMonthlyTotals(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">Lương giáo viên</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Lương tháng = giờ dạy × đơn giá/giờ (theo năm). Tính realtime.
          </p>
        </div>
        <a
          href={`/luong-gv/csv?month=${month}&year=${year}`}
          className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
        >
          Xuất CSV
        </a>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Tháng</span>
          <input
            name="month"
            type="number"
            min={1}
            max={12}
            defaultValue={month}
            className="w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Năm</span>
          <input
            name="year"
            type="number"
            defaultValue={year}
            className="w-32 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
        >
          Xem
        </button>
      </form>

      {/* Bảng lương tháng */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-[var(--foreground)]">
          Bảng lương tháng {formatMonth(month, year)}
        </h3>
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Giáo viên</th>
                <th className="px-4 py-3 text-right font-medium">Giờ dạy</th>
                <th className="px-4 py-3 text-right font-medium">Đơn giá/giờ</th>
                <th className="px-4 py-3 text-right font-medium">Lương</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {payroll.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[var(--muted-2)]">
                    Không có buổi dạy trong tháng này.
                  </td>
                </tr>
              )}
              {payroll.rows.map((r) => (
                <tr key={r.teacherId} className="hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-3">
                    <Link
                      href={`/giao-vien/${r.teacherId}`}
                      className="text-[var(--primary)] hover:underline"
                    >
                      {r.teacherName}
                    </Link>
                    <Link
                      href={`/luong-gv/${r.teacherId}/phieu?month=${payroll.month}&year=${payroll.year}`}
                      className="ml-2 text-xs text-[var(--muted-2)] hover:underline"
                    >
                      (phiếu)
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right text-[var(--muted)]">
                    {formatHours(r.gioDay)}
                  </td>
                  <td className="px-4 py-3 text-right text-[var(--muted)]">
                    {r.ratePerHour ? formatVND(r.ratePerHour) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--foreground)]">
                    {formatVND(r.luong)}
                  </td>
                </tr>
              ))}
            </tbody>
            {payroll.rows.length > 0 && (
              <tfoot className="border-t-2 border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--foreground)]">
                <tr>
                  <td className="px-4 py-3">TỔNG CỘNG</td>
                  <td className="px-4 py-3 text-right">
                    {formatHours(payroll.tongGio)}
                  </td>
                  <td className="px-4 py-3"></td>
                  <td className="px-4 py-3 text-right">
                    {formatVND(payroll.tongLuong)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Tổng hợp toàn trung tâm theo tháng */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-[var(--foreground)]">
          Tổng hợp lương theo tháng (toàn trung tâm)
        </h3>
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Tháng</th>
                <th className="px-4 py-3 text-right font-medium">
                  Tổng giờ dạy
                </th>
                <th className="px-4 py-3 text-right font-medium">Tổng lương</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {monthly.map((m) => {
                const active = m.month === month && m.year === year;
                return (
                  <tr
                    key={`${m.year}-${m.month}`}
                    className={
                      active
                        ? "bg-[var(--primary-soft)]"
                        : "hover:bg-[var(--surface-2)]"
                    }
                  >
                    <td className="px-4 py-2">
                      <Link
                        href={`/luong-gv?month=${m.month}&year=${m.year}`}
                        className="text-[var(--primary)] hover:underline"
                      >
                        {formatMonth(m.month, m.year)}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-right text-[var(--muted)]">
                      {formatHours(m.tongGio)}
                    </td>
                    <td className="px-4 py-2 text-right font-medium text-[var(--foreground)]">
                      {formatVND(m.tongLuong)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
