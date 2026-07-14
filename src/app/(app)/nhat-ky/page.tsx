import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/format";
import { PAGE_SIZE, parsePage } from "@/lib/url";
import { Pagination } from "@/components/pagination";
import {
  FilterBar,
  FilterField,
  SelectFilter,
} from "@/components/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { Table, type Column } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SP {
  entity?: string;
  action?: string;
  page?: string;
}

interface Row {
  id: number;
  createdAt: Date;
  entity: string;
  entityId: number | null;
  action: string;
  userName: string | null;
  changes: string | null;
}

const ENTITY_OPTS = [
  { value: "", label: "Tất cả" },
  { value: "Student", label: "Học viên" },
  { value: "Teacher", label: "Giáo viên" },
  { value: "Session", label: "Buổi học" },
  { value: "Payment", label: "Thu học phí" },
  { value: "TeacherRate", label: "Đơn giá GV" },
  { value: "ScheduleTemplate", label: "TKB mẫu" },
];

const ACTION_OPTS = [
  { value: "", label: "Tất cả" },
  { value: "CREATE", label: "Tạo" },
  { value: "UPDATE", label: "Sửa" },
  { value: "DELETE", label: "Xóa" },
];

function actionTone(a: string): "success" | "warning" | "danger" | "neutral" {
  if (a === "CREATE") return "success";
  if (a === "UPDATE") return "warning";
  if (a === "DELETE") return "danger";
  return "neutral";
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const user = await getCurrentUser();
  // Chỉ ADMIN xem nhật ký.
  if (user?.role !== "ADMIN") redirect("/");

  const sp = await searchParams;
  const page = parsePage(sp.page);
  const entity = sp.entity ?? "";
  const action = sp.action ?? "";

  const where: Prisma.AuditLogWhereInput = {};
  if (entity) where.entity = entity;
  if (action) where.action = action;

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const rows: Row[] = logs.map((l) => ({
    id: l.id,
    createdAt: l.createdAt,
    entity: l.entity,
    entityId: l.entityId,
    action: l.action,
    userName: l.userName,
    changes: l.changes,
  }));

  const entityLabel = (e: string) =>
    ENTITY_OPTS.find((o) => o.value === e)?.label ?? e;

  const columns: Column<Row>[] = [
    {
      key: "time",
      header: "Thời gian",
      cell: (r) => (
        <span className="whitespace-nowrap text-[var(--muted)]">
          {formatDate(r.createdAt)}{" "}
          {r.createdAt.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
    { key: "entity", header: "Đối tượng", cell: (r) => entityLabel(r.entity) },
    {
      key: "entityId",
      header: "Mã",
      cell: (r) => (r.entityId ? `#${r.entityId}` : "—"),
    },
    {
      key: "action",
      header: "Hành động",
      cell: (r) => <Badge tone={actionTone(r.action)}>{r.action}</Badge>,
    },
    { key: "user", header: "Người thực hiện", cell: (r) => r.userName ?? "—" },
    {
      key: "changes",
      header: "Chi tiết",
      cell: (r) => (
        <span className="font-mono text-xs text-[var(--muted-2)]">
          {r.changes ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Nhật ký hệ thống"
        subtitle={`${total.toLocaleString("vi-VN")} bản ghi audit. Chỉ ADMIN xem.`}
      />

      <FilterBar action="/nhat-ky">
        <FilterField label="Đối tượng">
          <SelectFilter name="entity" defaultValue={entity} options={ENTITY_OPTS} />
        </FilterField>
        <FilterField label="Hành động">
          <SelectFilter name="action" defaultValue={action} options={ACTION_OPTS} />
        </FilterField>
      </FilterBar>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        emptyTitle="Chưa có bản ghi nào"
        footer={
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            basePath="/nhat-ky"
            query={{ entity, action }}
          />
        }
      />
    </div>
  );
}
