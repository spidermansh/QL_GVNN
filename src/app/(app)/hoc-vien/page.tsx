import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getStudentFinanceBulk } from "@/lib/queries";
import { formatVND, formatSessions } from "@/lib/format";
import { statusLabel, STATUS_OPTIONS } from "@/lib/status-label";
import { PAGE_SIZE, parsePage } from "@/lib/url";
import { Pagination } from "@/components/pagination";
import {
  FilterBar,
  FilterField,
  TextFilter,
  SelectFilter,
} from "@/components/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { LinkButton } from "@/components/ui/button";
import { Table, type Column } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SP {
  q?: string;
  classId?: string;
  status?: string;
  page?: string;
}

interface Row {
  id: number;
  code: string;
  displayKey: string;
  grade: string | null;
  status: string;
  daThu: number;
  soDu: number;
  soBuoiConLai: number;
  hetPhi: boolean;
}

export default async function StudentListPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const q = (sp.q ?? "").trim();
  const status = sp.status ?? "";
  const classId = sp.classId ?? "";

  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.studentWrite);

  const where: Prisma.StudentWhereInput = {};
  if (q) {
    where.OR = [
      { nameVi: { contains: q } },
      { nameEn: { contains: q } },
      { displayKey: { contains: q } },
      { code: { contains: q } },
    ];
  }
  if (status) where.status = status;
  if (classId) where.classId = Number(classId);

  const [total, students, classes] = await Promise.all([
    prisma.student.count({ where }),
    prisma.student.findMany({
      where,
      orderBy: { code: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        code: true,
        displayKey: true,
        grade: true,
        status: true,
      },
    }),
    prisma.class.findMany({ orderBy: { name: "asc" } }),
  ]);

  const finance = await getStudentFinanceBulk(students.map((s) => s.id));
  const rows: Row[] = students.map((s) => {
    const f = finance.get(s.id);
    return {
      id: s.id,
      code: s.code,
      displayKey: s.displayKey,
      grade: s.grade,
      status: s.status,
      daThu: f?.daThu ?? 0,
      soDu: f?.soDu ?? 0,
      soBuoiConLai: f?.soBuoiConLai ?? 0,
      hetPhi: f?.hetHocPhi ?? false,
    };
  });
  const query = { q, classId, status };

  const columns: Column<Row>[] = [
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
          href={`/hoc-vien/${r.id}`}
          className="font-medium text-[var(--primary)] hover:underline"
        >
          {r.displayKey}
        </Link>
      ),
    },
    { key: "grade", header: "Lớp", cell: (r) => r.grade ?? "—" },
    {
      key: "daThu",
      header: "Đã thu",
      align: "right",
      cell: (r) => formatVND(r.daThu),
    },
    {
      key: "soDu",
      header: "Số dư",
      align: "right",
      cell: (r) => (
        <span
          className={`font-medium ${r.hetPhi ? "text-[var(--danger)]" : "text-[var(--success)]"}`}
        >
          {formatVND(r.soDu)}
        </span>
      ),
    },
    {
      key: "buoi",
      header: "Buổi còn lại",
      align: "right",
      cell: (r) => formatSessions(r.soBuoiConLai),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) =>
        r.hetPhi ? (
          <Badge tone="danger">HẾT HỌC PHÍ</Badge>
        ) : (
          <span className="text-[var(--muted)]">{statusLabel(r.status)}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Học viên"
        subtitle="Danh sách học viên — số dư tính realtime."
        action={
          canWrite ? (
            <LinkButton href="/hoc-vien/moi">+ Thêm học viên</LinkButton>
          ) : undefined
        }
      />

      <FilterBar action="/hoc-vien">
        <FilterField label="Tìm kiếm">
          <TextFilter name="q" defaultValue={q} placeholder="Tên / mã HV..." />
        </FilterField>
        <FilterField label="Lớp">
          <SelectFilter
            name="classId"
            defaultValue={classId}
            options={[
              { value: "", label: "Tất cả lớp" },
              ...classes.map((c) => ({ value: String(c.id), label: c.name })),
            ]}
          />
        </FilterField>
        <FilterField label="Trạng thái">
          <SelectFilter
            name="status"
            defaultValue={status}
            options={[{ value: "", label: "Tất cả" }, ...STATUS_OPTIONS]}
          />
        </FilterField>
      </FilterBar>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        rowClassName={(r) =>
          r.hetPhi ? "bg-[var(--danger-soft)]" : "hover:bg-[var(--surface-2)]"
        }
        emptyTitle="Không có học viên phù hợp"
        footer={
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            basePath="/hoc-vien"
            query={query}
          />
        }
      />
    </div>
  );
}
