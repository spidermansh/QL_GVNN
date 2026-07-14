import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { deletePayment } from "@/app/actions/payments";
import { formatVND, formatDate } from "@/lib/format";
import { PAGE_SIZE, parsePage } from "@/lib/url";
import { Pagination } from "@/components/pagination";
import {
  FilterBar,
  FilterField,
  TextFilter,
} from "@/components/filter-bar";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { PageHeader } from "@/components/ui/page-header";
import { LinkButton } from "@/components/ui/button";
import { Table, type Column } from "@/components/ui/table";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SP {
  q?: string;
  month?: string;
  year?: string;
  page?: string;
}

interface Row {
  id: number;
  date: Date;
  month: number;
  year: number;
  amount: number;
  method: string | null;
  collectedBy: string;
  studentId: number;
  code: string;
  displayKey: string;
}

export default async function PaymentListPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const q = (sp.q ?? "").trim();

  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.paymentWrite);

  const where: Prisma.PaymentWhereInput = {};
  if (sp.month) where.month = Number(sp.month);
  if (sp.year) where.year = Number(sp.year);
  if (q) {
    where.student = {
      OR: [
        { displayKey: { contains: q } },
        { code: { contains: q } },
        { nameVi: { contains: q } },
        { nameEn: { contains: q } },
      ],
    };
  }

  const [total, payments, users] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      orderBy: { date: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        date: true,
        month: true,
        year: true,
        amount: true,
        method: true,
        collectedByUserId: true,
        student: { select: { id: true, code: true, displayKey: true } },
      },
    }),
    prisma.user.findMany({ select: { id: true, name: true } }),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const rows: Row[] = payments.map((p) => ({
    id: p.id,
    date: p.date,
    month: p.month,
    year: p.year,
    amount: p.amount,
    method: p.method,
    collectedBy: p.collectedByUserId
      ? (userMap.get(p.collectedByUserId) ?? "—")
      : "—",
    studentId: p.student.id,
    code: p.student.code,
    displayKey: p.student.displayKey,
  }));

  const query = { q, month: sp.month ?? "", year: sp.year ?? "" };

  const columns: Column<Row>[] = [
    { key: "date", header: "Ngày", cell: (r) => formatDate(r.date) },
    {
      key: "code",
      header: "Mã HV",
      cell: (r) => (
        <span className="font-mono text-xs text-[var(--muted)]">{r.code}</span>
      ),
    },
    {
      key: "name",
      header: "Học viên",
      cell: (r) => (
        <Link
          href={`/hoc-vien/${r.studentId}`}
          className="text-[var(--primary)] hover:underline"
        >
          {r.displayKey}
        </Link>
      ),
    },
    {
      key: "amount",
      header: "Số tiền",
      align: "right",
      cell: (r) => (
        <span
          className={`font-medium ${r.amount < 0 ? "text-[var(--danger)]" : "text-[var(--success)]"}`}
        >
          {formatVND(r.amount)}
        </span>
      ),
    },
    {
      key: "month",
      header: "Tháng",
      cell: (r) => `${String(r.month).padStart(2, "0")}/${r.year}`,
    },
    { key: "method", header: "Phương thức", cell: (r) => r.method ?? "—" },
    { key: "by", header: "Người thu", cell: (r) => r.collectedBy },
  ];

  if (canWrite) {
    columns.push({
      key: "actions",
      header: "",
      cell: (r) => (
        <div className="flex gap-2">
          <Link
            href={`/thu-hoc-phi/${r.id}/phieu`}
            className="text-sm text-[var(--muted)] hover:underline"
          >
            Phiếu
          </Link>
          <Link
            href={`/thu-hoc-phi/${r.id}`}
            className="text-sm text-[var(--primary)] hover:underline"
          >
            Sửa
          </Link>
          <ConfirmSubmit
            action={deletePayment}
            hiddenFields={{ id: r.id }}
            confirmMessage="Xóa khoản thu này? Số dư học viên sẽ cập nhật lại."
            label="Xóa"
            className="text-sm text-[var(--danger)] hover:underline"
          />
        </div>
      ),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Thu học phí"
        subtitle={`${total.toLocaleString("vi-VN")} khoản thu.`}
        action={
          <div className="flex gap-2">
            <LinkButton href="/thu-hoc-phi/ma-tran" variant="outline">
              Ma trận theo tháng
            </LinkButton>
            {canWrite && (
              <LinkButton href="/thu-hoc-phi/moi">+ Ghi nhận thu</LinkButton>
            )}
          </div>
        }
      />

      <FilterBar action="/thu-hoc-phi">
        <FilterField label="Tìm học viên">
          <TextFilter name="q" defaultValue={q} placeholder="Tên / mã HV..." />
        </FilterField>
        <FilterField label="Tháng">
          <TextFilter name="month" defaultValue={sp.month} placeholder="1-12" />
        </FilterField>
        <FilterField label="Năm">
          <TextFilter name="year" defaultValue={sp.year} placeholder="2026" />
        </FilterField>
      </FilterBar>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        emptyTitle="Không có khoản thu phù hợp"
        footer={
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            basePath="/thu-hoc-phi"
            query={query}
          />
        }
      />
    </div>
  );
}
