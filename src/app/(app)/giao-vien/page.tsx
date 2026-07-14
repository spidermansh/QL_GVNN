import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getTeacherStatsBulk } from "@/lib/queries";
import { formatVND, formatHours } from "@/lib/format";
import { PAGE_SIZE, parsePage } from "@/lib/url";
import { PageHeader } from "@/components/ui/page-header";
import { LinkButton } from "@/components/ui/button";
import { Table, type Column } from "@/components/ui/table";
import { Badge, StatusPill } from "@/components/ui/badge";
import { Pagination } from "@/components/pagination";

export const dynamic = "force-dynamic";

const CURRENT_YEAR = 2026;

interface Row {
  id: number;
  name: string;
  active: boolean;
  rate: number;
  gioDay: number;
  luongDaTra: number;
  thieuDonGia: boolean;
}

export default async function TeacherListPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.teacherWrite);

  const [total, teachers] = await Promise.all([
    prisma.teacher.count(),
    prisma.teacher.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { rates: { where: { year: CURRENT_YEAR }, take: 1 } },
    }),
  ]);
  const stats = await getTeacherStatsBulk(teachers.map((t) => t.id));

  const rows: Row[] = teachers.map((t) => {
    const st = stats.get(t.id);
    const rate = t.rates[0]?.ratePerHour ?? 0;
    const gioDay = st?.gioDay ?? 0;
    return {
      id: t.id,
      name: t.name,
      active: t.active,
      rate,
      gioDay,
      luongDaTra: st?.luongDaTra ?? 0,
      // Cờ thieuDonGia (A4): còn dạy + có giờ nhưng chưa có đơn giá năm hiện hành.
      thieuDonGia: t.active && gioDay > 0 && rate <= 0,
    };
  });

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Giáo viên",
      cell: (r) => (
        <Link
          href={`/giao-vien/${r.id}`}
          className="font-medium text-[var(--primary)] hover:underline"
        >
          {r.name}
        </Link>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) =>
        r.active ? (
          <StatusPill tone="success" label="Đang dạy" />
        ) : (
          <Badge tone="neutral">Ngừng</Badge>
        ),
    },
    {
      key: "rate",
      header: `Đơn giá ${CURRENT_YEAR}`,
      align: "right",
      cell: (r) =>
        r.thieuDonGia ? (
          <Badge tone="danger">Chưa cấu hình đơn giá</Badge>
        ) : r.rate ? (
          formatVND(r.rate)
        ) : (
          "—"
        ),
    },
    {
      key: "gio",
      header: "Tổng giờ dạy",
      align: "right",
      cell: (r) => formatHours(r.gioDay),
    },
    {
      key: "luong",
      header: "Tổng lương đã trả",
      align: "right",
      cell: (r) => (
        <span className="font-medium">{formatVND(r.luongDaTra)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Giáo viên"
        subtitle={`Đơn giá hiện hành (năm ${CURRENT_YEAR}), giờ dạy & lương tính realtime.`}
        action={
          canWrite ? (
            <LinkButton href="/giao-vien/moi">+ Thêm giáo viên</LinkButton>
          ) : undefined
        }
      />

      {sp.msg === "teacher-has-sessions" && (
        <p className="rounded-lg bg-[var(--warning-soft)] px-4 py-2 text-sm text-[var(--warning)]">
          Giáo viên còn buổi học nên không thể xóa — đã chuyển sang trạng thái
          ngừng dạy.
        </p>
      )}

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        emptyTitle="Chưa có giáo viên"
        footer={
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            basePath="/giao-vien"
            query={{}}
          />
        }
      />
    </div>
  );
}
