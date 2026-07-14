import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getStudentFinance } from "@/lib/queries";
import { formatVND, formatDate } from "@/lib/format";
import { PRICE_PER_SESSION } from "@/lib/constants";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = {
  THU: "THU HỌC PHÍ",
  HOAN: "HOÀN TIỀN",
  DIEUCHINH: "ĐIỀU CHỈNH",
};

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pid = Number(id);

  const payment = await prisma.payment.findUnique({
    where: { id: pid },
    include: { student: { select: { id: true, code: true, displayKey: true } } },
  });
  if (!payment) notFound();

  const [finance, collector] = await Promise.all([
    getStudentFinance(payment.student.id),
    payment.collectedByUserId
      ? prisma.user.findUnique({
          where: { id: payment.collectedByUserId },
          select: { name: true },
        })
      : Promise.resolve(null),
  ]);

  const soBuoi = payment.amount / PRICE_PER_SESSION;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between no-print">
        <Link
          href="/thu-hoc-phi"
          className="text-sm text-[var(--primary)] hover:underline"
        >
          ← Về danh sách thu
        </Link>
        <PrintButton />
      </div>

      {/* Phiếu in A5 */}
      <div className="receipt mx-auto rounded-xl border border-[var(--border)] bg-white p-8 text-slate-900">
        <div className="text-center">
          <h1 className="text-xl font-bold">KIM ACADEMY</h1>
          <p className="text-sm text-slate-500">Trung tâm Anh ngữ GVNN</p>
          <h2 className="mt-4 text-lg font-bold">
            PHIẾU {TYPE_LABEL[payment.type] ?? "THU HỌC PHÍ"}
          </h2>
          <p className="text-sm text-slate-500">Số phiếu: #{payment.id}</p>
        </div>

        <div className="mt-6 space-y-2 text-sm">
          <Row label="Học viên">
            {payment.student.displayKey}{" "}
            <span className="font-mono text-xs text-slate-500">
              [{payment.student.code}]
            </span>
          </Row>
          <Row label="Ngày">{formatDate(payment.date)}</Row>
          <Row label="Tháng ghi nhận">
            {String(payment.month).padStart(2, "0")}/{payment.year}
          </Row>
          <Row label="Loại khoản">
            {TYPE_LABEL[payment.type] ?? payment.type}
          </Row>
          <Row label="Phương thức">{payment.method ?? "—"}</Row>
          <Row label="Số tiền">
            <span className="text-base font-bold">
              {formatVND(payment.amount)}
            </span>
          </Row>
          <Row label="Số buổi tương ứng">
            {soBuoi.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} buổi
            <span className="ml-1 text-xs text-slate-400">
              (100.000đ/buổi)
            </span>
          </Row>
          <Row label="Số dư hiện tại">
            <span
              className={
                finance.soDu <= 0
                  ? "font-bold text-red-600"
                  : "font-bold text-emerald-600"
              }
            >
              {formatVND(finance.soDu)}
            </span>
          </Row>
          {payment.note && <Row label="Ghi chú">{payment.note}</Row>}
        </div>

        <div className="mt-8 flex justify-between text-sm">
          <div className="text-center">
            <p className="font-medium">Người nộp</p>
            <p className="mt-8 text-xs text-slate-400">(Ký, ghi rõ họ tên)</p>
          </div>
          <div className="text-center">
            <p className="font-medium">Người thu</p>
            <p className="mt-8">{collector?.name ?? "—"}</p>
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
