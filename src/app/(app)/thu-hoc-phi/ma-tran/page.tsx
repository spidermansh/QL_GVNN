import Link from "next/link";
import { getPaymentMatrix } from "@/lib/queries";
import { formatVND } from "@/lib/format";

export const dynamic = "force-dynamic";

function monthLabel(month: number, year: number): string {
  return `${String(month).padStart(2, "0")}/${year}`;
}

export default async function PaymentMatrixPage() {
  const matrix = await getPaymentMatrix();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/thu-hoc-phi"
            className="text-sm text-blue-600 hover:underline"
          >
            ← Danh sách khoản thu
          </Link>
          <h2 className="mt-1 text-2xl font-bold text-slate-800">
            Ma trận thu theo tháng
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Hàng = học viên, cột = tháng. Số dư & cảnh báo tính realtime.
          </p>
        </div>
        {/* Route handler tải file — dùng <a> để trình duyệt tải xuống. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/thu-hoc-phi/ma-tran/csv"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          Xuất CSV
        </a>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="sticky left-0 bg-slate-50 px-4 py-3 font-medium">
                Học viên
              </th>
              {matrix.months.map((m) => (
                <th
                  key={m.key}
                  className="whitespace-nowrap px-3 py-3 text-right font-medium"
                >
                  {monthLabel(m.month, m.year)}
                </th>
              ))}
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">
                Tổng đã thu
              </th>
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium">
                Số dư
              </th>
              <th className="px-4 py-3 font-medium">Cảnh báo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.rows.length === 0 && (
              <tr>
                <td
                  colSpan={matrix.months.length + 4}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Chưa có khoản thu.
                </td>
              </tr>
            )}
            {matrix.rows.map((r) => (
              <tr
                key={r.studentId}
                className={r.hetHocPhi ? "bg-red-50" : "hover:bg-slate-50"}
              >
                <td className="sticky left-0 bg-white px-4 py-2">
                  <Link
                    href={`/hoc-vien/${r.studentId}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {r.displayKey}
                  </Link>
                  <span className="ml-1 font-mono text-xs text-slate-400">
                    {r.code}
                  </span>
                </td>
                {matrix.months.map((m) => {
                  const v = r.cells.get(m.key);
                  return (
                    <td
                      key={m.key}
                      className="whitespace-nowrap px-3 py-2 text-right text-slate-600"
                    >
                      {v ? formatVND(v) : ""}
                    </td>
                  );
                })}
                <td className="whitespace-nowrap px-4 py-2 text-right font-medium text-slate-700">
                  {formatVND(r.daThu)}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-2 text-right font-medium ${
                    r.hetHocPhi ? "text-red-600" : "text-emerald-600"
                  }`}
                >
                  {formatVND(r.soDu)}
                </td>
                <td className="px-4 py-2">
                  {r.hetHocPhi && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                      HẾT HỌC PHÍ
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
