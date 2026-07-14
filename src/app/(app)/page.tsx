import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  getMonthlyReports,
  getFeeAlerts,
  getAbsenceAlerts,
  currentWeek,
} from "@/lib/queries";
import { formatVND, formatPercent, formatMonth } from "@/lib/format";
import { ReportChart, type ChartPoint } from "@/components/report-chart";
import { StatCard } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

async function getStats() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [
    totalStudents,
    activeStudents,
    teachers,
    totalSessions,
    payAgg,
    reports,
    feeAlerts,
    absenceAlerts,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.teacher.count({ where: { active: true } }),
    prisma.session.count(),
    prisma.payment.aggregate({ _sum: { amount: true } }),
    getMonthlyReports(),
    getFeeAlerts(),
    getAbsenceAlerts(currentWeek()),
  ]);

  const daThuTong = payAgg._sum.amount ?? 0;

  // Tháng hiện tại (dựa vào báo cáo runtime)
  const thisMonth = reports.find((r) => r.month === month && r.year === year);
  const doanhThuThang = thisMonth?.doanhThuGhiNhan ?? 0;
  const chiThang = thisMonth?.chiLuong ?? 0;
  const loiNhuanThang = doanhThuThang - chiThang;
  const tySuatThang = doanhThuThang
    ? (loiNhuanThang / doanhThuThang) * 100
    : 0;

  // Doanh thu ghi nhận toàn kỳ
  const doanhThuGhiNhan = reports.reduce((s, r) => s + r.doanhThuGhiNhan, 0);

  const absenceRed = absenceAlerts.filter((a) => a.muc === "do");
  const feeRed = feeAlerts.filter((a) => a.muc === "do");

  return {
    totalStudents,
    activeStudents,
    stoppedStudents: totalStudents - activeStudents,
    teachers,
    totalSessions,
    daThuTong,
    doanhThuGhiNhan,
    congNo: daThuTong - doanhThuGhiNhan,
    month,
    year,
    doanhThuThang,
    loiNhuanThang,
    tySuatThang,
    reports,
    feeRed,
    absenceRed,
    totalAlerts: feeAlerts.length + absenceRed.length,
  };
}

// Map accent cũ (blue/green/amber/red/slate) sang StatCard primitive.
const ACCENT_MAP: Record<
  string,
  "primary" | "success" | "warning" | "danger" | "neutral"
> = {
  blue: "primary",
  green: "success",
  amber: "warning",
  red: "danger",
  slate: "neutral",
};

function KpiCard({
  label,
  value,
  hint,
  accent = "blue",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: string;
  href?: string;
}) {
  return (
    <StatCard
      label={label}
      value={value}
      hint={hint}
      accent={ACCENT_MAP[accent] ?? "primary"}
      href={href}
    />
  );
}

export default async function DashboardPage() {
  const s = await getStats();

  // 12 tháng gần nhất cho biểu đồ
  const last12: ChartPoint[] = s.reports.slice(-12).map((r) => ({
    label: formatMonth(r.month, r.year),
    thu: r.doanhThuGhiNhan,
    chi: r.chiLuong,
    loiNhuan: r.loiNhuan,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bảng điều khiển"
        subtitle="Tổng quan hoạt động trung tâm (số liệu tính realtime từ dữ liệu gốc)."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Học viên đang học"
          value={String(s.activeStudents)}
          hint={`${s.stoppedStudents} đã ngưng`}
          accent="green"
        />
        <KpiCard
          label="Học viên ngưng học"
          value={String(s.stoppedStudents)}
          accent="amber"
        />
        <KpiCard
          label={`Doanh thu tháng ${formatMonth(s.month, s.year)}`}
          value={formatVND(s.doanhThuThang)}
          accent="blue"
        />
        <KpiCard
          label="Lợi nhuận tháng"
          value={formatVND(s.loiNhuanThang)}
          hint={`Tỉ suất ${formatPercent(s.tySuatThang)}`}
          accent="green"
        />
        <KpiCard
          label="Tổng cảnh báo"
          value={String(s.totalAlerts)}
          hint="hết phí + nghỉ 3 tuần"
          accent="red"
          href="/canh-bao"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Tổng đã thu (toàn kỳ)"
          value={formatVND(s.daThuTong)}
          accent="green"
        />
        <KpiCard
          label="Doanh thu ghi nhận (toàn kỳ)"
          value={formatVND(s.doanhThuGhiNhan)}
          accent="blue"
        />
        <KpiCard
          label="Thu trước / công nợ"
          value={formatVND(s.congNo)}
          hint="đã thu − đã học"
          accent="amber"
        />
      </div>

      {/* Biểu đồ 12 tháng */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--foreground)]">
            Thu-Chi-Lợi nhuận (12 tháng gần nhất)
          </h3>
          <Link
            href="/bao-cao"
            className="text-sm text-[var(--primary)] hover:underline"
          >
            Xem báo cáo đầy đủ →
          </Link>
        </div>
        {last12.length === 0 ? (
          <p className="py-10 text-center text-[var(--muted-2)]">
            Chưa có dữ liệu.
          </p>
        ) : (
          <ReportChart data={last12} />
        )}
      </section>

      {/* Danh sách cảnh báo nhanh */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <QuickAlertList
          title="Học viên hết học phí"
          emptyText="Không có HV hết học phí."
          href="/canh-bao?tab=hoc-phi"
          items={s.feeRed.slice(0, 8).map((a) => ({
            id: a.studentId,
            label: a.displayKey,
            sub: formatVND(a.soDu),
          }))}
          more={s.feeRed.length}
        />
        <QuickAlertList
          title="Học viên nghỉ 3 tuần liên tiếp"
          emptyText="Không có HV nghỉ 3 tuần."
          href="/canh-bao?tab=nghi"
          items={s.absenceRed.slice(0, 8).map((a) => ({
            id: a.studentId,
            label: a.displayKey,
            sub: "nghỉ 3 tuần",
          }))}
          more={s.absenceRed.length}
        />
      </div>
    </div>
  );
}

function QuickAlertList({
  title,
  emptyText,
  href,
  items,
  more,
}: {
  title: string;
  emptyText: string;
  href: string;
  items: { id: number; label: string; sub: string }[];
  more: number;
}) {
  return (
    <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-[var(--foreground)]">{title}</h3>
        <Link
          href={href}
          className="text-sm text-[var(--primary)] hover:underline"
        >
          Xem tất cả ({more})
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--muted-2)]">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-center justify-between py-2 text-sm"
            >
              <Link
                href={`/hoc-vien/${it.id}`}
                className="text-[var(--primary)] hover:underline"
              >
                {it.label}
              </Link>
              <span className="text-[var(--danger)]">{it.sub}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
