import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import {
  getMonthlyReports,
  getTopTeachersByHours,
  type MonthReport,
} from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { tienDaHoc } from "@/lib/finance";
import {
  formatVND,
  formatHours,
  formatPercent,
  formatMonth,
} from "@/lib/format";
import { ReportChart, type ChartPoint } from "@/components/report-chart";

export const dynamic = "force-dynamic";

interface SP {
  tuThang?: string; // "2025-1"
  denThang?: string;
}

function parseMonthKey(v: string | undefined): { y: number; m: number } | null {
  if (!v) return null;
  const [y, m] = v.split("-").map(Number);
  if (!y || !m) return null;
  return { y, m };
}

function inRange(
  r: MonthReport,
  from: { y: number; m: number } | null,
  to: { y: number; m: number } | null,
): boolean {
  const v = r.year * 12 + r.month;
  if (from && v < from.y * 12 + from.m) return false;
  if (to && v > to.y * 12 + to.m) return false;
  return true;
}

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.financeView)) redirect("/");

  const sp = await searchParams;
  const from = parseMonthKey(sp.tuThang);
  const to = parseMonthKey(sp.denThang);

  const [allReports, topTeachers, totalStudents, activeStudents, payAgg, gioAgg] =
    await Promise.all([
      getMonthlyReports(),
      getTopTeachersByHours(10),
      prisma.student.count(),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.payment.aggregate({ _sum: { amount: true } }),
      prisma.sessionStudent.findMany({
        where: { attended: true },
        select: { session: { select: { hourForStudent: true } } },
      }),
    ]);

  const reports = allReports.filter((r) => inRange(r, from, to));

  const tongThu = reports.reduce((s, r) => s + r.daThu, 0);
  const tongGhiNhan = reports.reduce((s, r) => s + r.doanhThuGhiNhan, 0);
  const tongChi = reports.reduce((s, r) => s + r.chiLuong, 0);
  const tongLN = tongGhiNhan - tongChi;
  const tySuat = tongGhiNhan ? (tongLN / tongGhiNhan) * 100 : 0;

  // Doanh thu toàn thời gian (accrual vs đã thu) cho thẻ tổng.
  const daThuAll = payAgg._sum.amount ?? 0;
  const gioTong = gioAgg.reduce((s, r) => s + r.session.hourForStudent, 0);
  const ghiNhanAll = tienDaHoc(gioTong);
  const congNoAll = daThuAll - ghiNhanAll;

  const chartData: ChartPoint[] = reports.map((r) => ({
    label: formatMonth(r.month, r.year),
    thu: r.doanhThuGhiNhan,
    chi: r.chiLuong,
    loiNhuan: r.loiNhuan,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">Báo cáo tổng hợp</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Thu-chi-lợi nhuận theo tháng, số HV, doanh thu accrual. Tính realtime.
          </p>
        </div>
        <a
          href={`/bao-cao/csv${sp.tuThang || sp.denThang ? `?tuThang=${sp.tuThang ?? ""}&denThang=${sp.denThang ?? ""}` : ""}`}
          className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
        >
          Xuất CSV
        </a>
      </div>

      {/* Thẻ tổng số HV + accrual */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card label="HV đăng ký" value={String(totalStudents)} accent="slate" />
        <Card
          label="HV đang học"
          value={String(activeStudents)}
          accent="green"
        />
        <Card
          label="HV ngưng học"
          value={String(totalStudents - activeStudents)}
          accent="amber"
        />
        <Card
          label="Công nợ / thu trước"
          value={formatVND(congNoAll)}
          hint="đã thu − đã học (toàn kỳ)"
          accent="amber"
        />
      </div>

      {/* Bộ lọc khoảng thời gian */}
      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Từ tháng</span>
          <MonthSelect name="tuThang" reports={allReports} value={sp.tuThang} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Đến tháng</span>
          <MonthSelect name="denThang" reports={allReports} value={sp.denThang} />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
        >
          Lọc
        </button>
        <Link
          href="/bao-cao"
          className="rounded-lg border border-[var(--border-strong)] px-4 py-2 text-sm text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
        >
          Xóa lọc
        </Link>
      </form>

      {/* Thẻ tổng khoảng đã chọn */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card label="Đã thu (khoảng)" value={formatVND(tongThu)} accent="green" />
        <Card
          label="Doanh thu ghi nhận"
          value={formatVND(tongGhiNhan)}
          accent="blue"
        />
        <Card label="Chi lương GV" value={formatVND(tongChi)} accent="red" />
        <Card
          label="Lợi nhuận"
          value={formatVND(tongLN)}
          hint={`Tỉ suất ${formatPercent(tySuat)}`}
          accent="green"
        />
      </div>

      {/* Biểu đồ */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <h3 className="mb-3 text-lg font-semibold text-[var(--foreground)]">
          Thu-Chi-Lợi nhuận theo tháng
        </h3>
        {chartData.length === 0 ? (
          <p className="py-10 text-center text-[var(--muted-2)]">Không có dữ liệu.</p>
        ) : (
          <ReportChart data={chartData} />
        )}
      </section>

      {/* Bảng chi tiết theo tháng */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-[var(--foreground)]">
          Chi tiết theo tháng
        </h3>
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Tháng</th>
                <th className="px-4 py-3 text-right font-medium">Đã thu</th>
                <th className="px-4 py-3 text-right font-medium">
                  Doanh thu ghi nhận
                </th>
                <th className="px-4 py-3 text-right font-medium">Chi lương</th>
                <th className="px-4 py-3 text-right font-medium">Lợi nhuận</th>
                <th className="px-4 py-3 text-right font-medium">Tỉ suất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {reports.map((r) => (
                <tr key={r.key} className="hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-2 text-[var(--foreground)]">
                    {formatMonth(r.month, r.year)}
                  </td>
                  <td className="px-4 py-2 text-right text-[var(--muted)]">
                    {formatVND(r.daThu)}
                  </td>
                  <td className="px-4 py-2 text-right text-[var(--primary)]">
                    {formatVND(r.doanhThuGhiNhan)}
                  </td>
                  <td className="px-4 py-2 text-right text-[var(--danger)]">
                    {formatVND(r.chiLuong)}
                  </td>
                  <td
                    className={`px-4 py-2 text-right font-medium ${
                      r.loiNhuan >= 0 ? "text-[var(--success)]" : "text-[var(--danger)]"
                    }`}
                  >
                    {formatVND(r.loiNhuan)}
                  </td>
                  <td className="px-4 py-2 text-right text-[var(--muted)]">
                    {formatPercent(r.tySuat)}
                  </td>
                </tr>
              ))}
            </tbody>
            {reports.length > 0 && (
              <tfoot className="border-t-2 border-[var(--border)] bg-[var(--surface-2)] font-semibold text-[var(--foreground)]">
                <tr>
                  <td className="px-4 py-3">TỔNG</td>
                  <td className="px-4 py-3 text-right">{formatVND(tongThu)}</td>
                  <td className="px-4 py-3 text-right">
                    {formatVND(tongGhiNhan)}
                  </td>
                  <td className="px-4 py-3 text-right">{formatVND(tongChi)}</td>
                  <td className="px-4 py-3 text-right">{formatVND(tongLN)}</td>
                  <td className="px-4 py-3 text-right">
                    {formatPercent(tySuat)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <p className="mt-2 text-xs text-[var(--muted-2)]">
          Doanh thu ghi nhận (accrual) = giờ đã học × 200.000đ. Chênh lệch với đã
          thu = nợ ngắn hạn / thu trước của học viên.
        </p>
      </section>

      {/* Top GV theo giờ dạy */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-[var(--foreground)]">
          Top giáo viên theo giờ dạy
        </h3>
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Giáo viên</th>
                <th className="px-4 py-3 text-right font-medium">
                  Tổng giờ dạy
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {topTeachers.map((t, i) => (
                <tr key={t.teacherId} className="hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-2 text-[var(--muted-2)]">{i + 1}</td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/giao-vien/${t.teacherId}`}
                      className="text-[var(--primary)] hover:underline"
                    >
                      {t.teacherName}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-right text-[var(--foreground)]">
                    {formatHours(t.gioDay)}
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

function Card({
  label,
  value,
  hint,
  accent = "slate",
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
}) {
  const colors: Record<string, string> = {
    blue: "text-[var(--primary)]",
    green: "text-[var(--success)]",
    amber: "text-[var(--warning)]",
    red: "text-[var(--danger)]",
    slate: "text-[var(--foreground)]",
  };
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${colors[accent]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--muted-2)]">{hint}</p>}
    </div>
  );
}

function MonthSelect({
  name,
  reports,
  value,
}: {
  name: string;
  reports: MonthReport[];
  value?: string;
}) {
  return (
    <select
      name={name}
      defaultValue={value ?? ""}
      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
    >
      <option value="">—</option>
      {reports.map((r) => (
        <option key={r.key} value={`${r.year}-${r.month}`}>
          {formatMonth(r.month, r.year)}
        </option>
      ))}
    </select>
  );
}
