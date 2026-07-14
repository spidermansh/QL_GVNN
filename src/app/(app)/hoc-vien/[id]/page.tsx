import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getStudentFinance } from "@/lib/queries";
import { deleteStudent } from "@/app/actions/students";
import { formatVND, formatHours, formatSessions, formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/status-label";
import { parsePage, PAGE_SIZE } from "@/lib/url";
import { Pagination } from "@/components/pagination";
import { ConfirmSubmit } from "@/components/confirm-submit";

export const dynamic = "force-dynamic";

function Stat({
  label,
  value,
  accent = "slate",
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  const colors: Record<string, string> = {
    green: "text-emerald-600",
    blue: "text-blue-600",
    red: "text-red-600",
    slate: "text-slate-700",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${colors[accent]}`}>{value}</p>
    </div>
  );
}

export default async function StudentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ spage?: string }>;
}) {
  const { id } = await params;
  const sid = Number(id);
  const sp = await searchParams;
  const spage = parsePage(sp.spage);

  const student = await prisma.student.findUnique({
    where: { id: sid },
    include: {
      class: true,
      payments: { orderBy: { date: "desc" } },
    },
  });
  if (!student) notFound();

  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.studentWrite);

  const finance = await getStudentFinance(sid);

  const [totalSessions, sessionRows] = await Promise.all([
    prisma.sessionStudent.count({ where: { studentId: sid } }),
    prisma.sessionStudent.findMany({
      where: { studentId: sid },
      orderBy: { session: { date: "desc" } },
      skip: (spage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        attended: true,
        score: true,
        session: {
          select: {
            id: true,
            date: true,
            dayOfWeek: true,
            hourForStudent: true,
            teacher: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/hoc-vien"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Danh sách học viên
          </Link>
          <h2 className="mt-1 text-2xl font-bold text-slate-800">
            {student.displayKey}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Mã: <span className="font-mono">{student.code}</span> · Lớp:{" "}
            {student.grade ?? "—"} · {statusLabel(student.status)}
            {student.zaloGroup ? ` · Zalo: ${student.zaloGroup}` : ""}
          </p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Link
              href={`/hoc-vien/${sid}/sua`}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              Sửa
            </Link>
            <ConfirmSubmit
              action={deleteStudent}
              hiddenFields={{ id: sid }}
              confirmMessage={`Xóa học viên "${student.displayKey}"? Mọi khoản thu và buổi học liên quan cũng bị xóa. Không thể hoàn tác.`}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Tổng đã thu" value={formatVND(finance.daThu)} accent="green" />
        <Stat
          label="Tiền đã học"
          value={formatVND(finance.tienDaHoc)}
          accent="blue"
        />
        <Stat
          label="Số dư"
          value={formatVND(finance.soDu)}
          accent={finance.hetHocPhi ? "red" : "green"}
        />
        <Stat
          label="Số buổi còn lại"
          value={formatSessions(finance.soBuoiConLai)}
          accent={finance.hetHocPhi ? "red" : "slate"}
        />
      </div>
      <p className="text-sm text-slate-500">
        Đã học {formatHours(finance.gioDaHoc)}
        {finance.hetHocPhi && (
          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            HẾT HỌC PHÍ
          </span>
        )}
      </p>

      {/* Lịch sử khoản thu */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-slate-800">
          Lịch sử khoản thu ({student.payments.length})
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Ngày</th>
                <th className="px-4 py-2 font-medium">Tháng</th>
                <th className="px-4 py-2 text-right font-medium">Số tiền</th>
                <th className="px-4 py-2 font-medium">Phương thức</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {student.payments.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    Chưa có khoản thu.
                  </td>
                </tr>
              )}
              {student.payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 text-slate-600">
                    {formatDate(p.date)}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {p.month}/{p.year}
                  </td>
                  <td className="px-4 py-2 text-right font-medium text-emerald-600">
                    {formatVND(p.amount)}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {p.method ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lịch sử buổi học */}
      <section>
        <h3 className="mb-2 text-lg font-semibold text-slate-800">
          Lịch sử buổi học ({totalSessions})
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Ngày</th>
                <th className="px-4 py-2 font-medium">Thứ</th>
                <th className="px-4 py-2 font-medium">Giáo viên</th>
                <th className="px-4 py-2 text-right font-medium">Giờ HV</th>
                <th className="px-4 py-2 font-medium">Điểm danh</th>
                <th className="px-4 py-2 font-medium">Điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessionRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    Chưa có buổi học.
                  </td>
                </tr>
              )}
              {sessionRows.map((r, i) => (
                <tr key={`${r.session.id}-${i}`}>
                  <td className="px-4 py-2 text-slate-600">
                    {formatDate(r.session.date)}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {r.session.dayOfWeek ?? "—"}
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {r.session.teacher.name}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-600">
                    {formatHours(r.session.hourForStudent)}
                  </td>
                  <td className="px-4 py-2">
                    {r.attended ? (
                      <span className="text-emerald-600">Có mặt</span>
                    ) : (
                      <span className="text-slate-400">Vắng</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-slate-600">{r.score ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={spage}
            pageSize={PAGE_SIZE}
            total={totalSessions}
            basePath={`/hoc-vien/${sid}`}
            query={{}}
            pageParam="spage"
          />
        </div>
      </section>
    </div>
  );
}
