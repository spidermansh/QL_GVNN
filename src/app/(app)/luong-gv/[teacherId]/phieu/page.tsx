import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { formatVND, formatHours, formatDate, formatMonth } from "@/lib/format";
import { gioDayGV, luongGVThang } from "@/lib/finance";
import { PrintButton } from "@/components/print-button";
import { ToastFromQuery } from "@/components/ui/toast";
import { chotLuong, moKhoaLuong } from "@/app/actions/payroll";

export const dynamic = "force-dynamic";

interface SP {
  month?: string;
  year?: string;
  toast?: string;
}

export default async function PayslipPage({
  params,
  searchParams,
}: {
  params: Promise<{ teacherId: string }>;
  searchParams: Promise<SP>;
}) {
  const { teacherId } = await params;
  const sp = await searchParams;
  const tid = Number(teacherId);
  const now = new Date();
  const month = sp.month ? Number(sp.month) : now.getMonth() + 1;
  const year = sp.year ? Number(sp.year) : now.getFullYear();

  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.financeView)) redirect("/");

  const teacher = await prisma.teacher.findUnique({
    where: { id: tid },
    select: { id: true, name: true },
  });
  if (!teacher) notFound();

  const [sessions, rate] = await Promise.all([
    prisma.session.findMany({
      where: { teacherId: tid, month, year },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      select: {
        id: true,
        date: true,
        startTime: true,
        endTime: true,
        grade: true,
        hourForTeacher: true,
        paid: true,
      },
    }),
    prisma.teacherRate.findFirst({
      where: { teacherId: tid, year },
      select: { ratePerHour: true },
    }),
  ]);

  const rph = rate?.ratePerHour ?? 0;
  const gioDay = gioDayGV(sessions.map((s) => ({ hourForTeacher: s.hourForTeacher })));
  const luong = luongGVThang(
    sessions.map((s) => ({ hourForTeacher: s.hourForTeacher })),
    rph,
  );
  const daChot = sessions.length > 0 && sessions.every((s) => s.paid);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <ToastFromQuery message={sp.toast ?? null} />
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <a
          href="/luong-gv"
          className="text-sm text-[var(--primary)] hover:underline"
        >
          ← Về bảng lương
        </a>
        <div className="flex items-center gap-2">
          {daChot ? (
            <form action={moKhoaLuong}>
              <input type="hidden" name="teacherId" value={tid} />
              <input type="hidden" name="month" value={month} />
              <input type="hidden" name="year" value={year} />
              <button
                type="submit"
                className="rounded-lg border border-[var(--warning)] px-4 py-2 text-sm font-medium text-[var(--warning)] transition hover:bg-[var(--warning-soft)]"
              >
                Mở khóa lương
              </button>
            </form>
          ) : (
            sessions.length > 0 && (
              <form action={chotLuong}>
                <input type="hidden" name="teacherId" value={tid} />
                <input type="hidden" name="month" value={month} />
                <input type="hidden" name="year" value={year} />
                <button
                  type="submit"
                  className="rounded-lg border border-[var(--success)] px-4 py-2 text-sm font-medium text-[var(--success)] transition hover:bg-[var(--success-soft)]"
                >
                  Chốt lương tháng
                </button>
              </form>
            )
          )}
          <PrintButton label="In phiếu lương" />
        </div>
      </div>

      <div className="receipt mx-auto rounded-xl border border-[var(--border)] bg-white p-8 text-slate-900">
        <div className="text-center">
          <h1 className="text-xl font-bold">KIM ACADEMY</h1>
          <p className="text-sm text-slate-500">Trung tâm Anh ngữ GVNN</p>
          <h2 className="mt-4 text-lg font-bold">
            PHIẾU LƯƠNG THÁNG {formatMonth(month, year)}
          </h2>
          {daChot && (
            <p className="mt-1 text-sm font-medium text-emerald-600">
              ✓ Đã chốt lương (khóa sửa buổi)
            </p>
          )}
        </div>

        <div className="mt-6 space-y-2 text-sm">
          <Row label="Giáo viên">{teacher.name}</Row>
          <Row label="Tổng giờ dạy">{formatHours(gioDay)}</Row>
          <Row label="Đơn giá/giờ">
            {rph ? formatVND(rph) : "Chưa cấu hình"}
          </Row>
          <Row label="Số buổi">{sessions.length} buổi</Row>
          <Row label="Tổng lương">
            <span className="text-base font-bold">{formatVND(luong)}</span>
          </Row>
        </div>

        <h3 className="mt-6 text-sm font-semibold">Chi tiết buổi dạy</h3>
        <table className="mt-2 w-full text-xs">
          <thead className="border-b border-slate-300 text-left text-slate-500">
            <tr>
              <th className="py-1">Ngày</th>
              <th className="py-1">Giờ</th>
              <th className="py-1">Lớp</th>
              <th className="py-1 text-right">Giờ GV</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-400">
                  Không có buổi dạy trong tháng này.
                </td>
              </tr>
            )}
            {sessions.map((s) => (
              <tr key={s.id} className="border-b border-dashed border-slate-200">
                <td className="py-1">{formatDate(s.date)}</td>
                <td className="py-1">
                  {s.startTime ?? "—"}
                  {s.endTime ? `–${s.endTime}` : ""}
                </td>
                <td className="py-1">{s.grade ?? "—"}</td>
                <td className="py-1 text-right">{formatHours(s.hourForTeacher)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-8 flex justify-between text-sm">
          <div className="text-center">
            <p className="font-medium">Giáo viên</p>
            <p className="mt-8 text-xs text-slate-400">(Ký, ghi rõ họ tên)</p>
          </div>
          <div className="text-center">
            <p className="font-medium">Kế toán</p>
            <p className="mt-8 text-xs text-slate-400">(Ký, ghi rõ họ tên)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between border-b border-dashed border-slate-200 py-1">
      <span className="text-slate-500">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}
