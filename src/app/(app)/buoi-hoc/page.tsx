import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { formatDate, formatHours } from "@/lib/format";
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
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SP {
  date?: string;
  week?: string;
  month?: string;
  year?: string;
  teacherId?: string;
  grade?: string;
  page?: string;
}

interface Row {
  id: number;
  date: Date;
  dayOfWeek: string | null;
  teacherName: string;
  grade: string | null;
  startTime: string | null;
  endTime: string | null;
  hourForStudent: number;
  hourForTeacher: number;
  students: { attended: boolean; score: string | null; label: string }[];
}

export default async function SessionListPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);

  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.sessionWrite);

  const where: Prisma.SessionWhereInput = {};
  if (sp.date) {
    const d = new Date(sp.date + "T00:00:00");
    if (!Number.isNaN(d.getTime())) {
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      where.date = { gte: d, lt: next };
    }
  }
  if (sp.week) where.week = Number(sp.week);
  if (sp.month) where.month = Number(sp.month);
  if (sp.year) where.year = Number(sp.year);
  if (sp.teacherId) where.teacherId = Number(sp.teacherId);
  if (sp.grade) where.grade = { contains: sp.grade };

  const [total, sessions, teachers] = await Promise.all([
    prisma.session.count({ where }),
    prisma.session.findMany({
      where,
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        date: true,
        dayOfWeek: true,
        grade: true,
        startTime: true,
        endTime: true,
        hourForStudent: true,
        hourForTeacher: true,
        teacher: { select: { name: true } },
        students: {
          select: {
            attended: true,
            score: true,
            student: { select: { displayKey: true } },
          },
        },
      },
    }),
    prisma.teacher.findMany({ orderBy: { name: "asc" } }),
  ]);

  const rows: Row[] = sessions.map((s) => ({
    id: s.id,
    date: s.date,
    dayOfWeek: s.dayOfWeek,
    teacherName: s.teacher.name,
    grade: s.grade,
    startTime: s.startTime,
    endTime: s.endTime,
    hourForStudent: s.hourForStudent,
    hourForTeacher: s.hourForTeacher,
    students: s.students.map((ss) => ({
      attended: ss.attended,
      score: ss.score,
      label: ss.student.displayKey,
    })),
  }));

  const query = {
    date: sp.date ?? "",
    week: sp.week ?? "",
    month: sp.month ?? "",
    year: sp.year ?? "",
    teacherId: sp.teacherId ?? "",
    grade: sp.grade ?? "",
  };

  const columns: Column<Row>[] = [
    { key: "date", header: "Ngày", cell: (r) => formatDate(r.date) },
    { key: "dow", header: "Thứ", cell: (r) => r.dayOfWeek ?? "—" },
    { key: "teacher", header: "Giáo viên", cell: (r) => r.teacherName },
    { key: "grade", header: "Lớp", cell: (r) => r.grade ?? "—" },
    {
      key: "students",
      header: "Học viên",
      cell: (r) => (
        <div className="flex flex-col gap-0.5">
          {r.students.map((ss, i) => (
            <span
              key={i}
              className={
                ss.attended
                  ? "text-[var(--foreground)]"
                  : "text-[var(--muted-2)] line-through"
              }
            >
              {ss.label}
              {ss.score ? (
                <span className="ml-1 text-xs text-[var(--primary)]">
                  ({ss.score})
                </span>
              ) : null}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "gio",
      header: "Giờ",
      cell: (r) =>
        `${r.startTime ?? "—"}${r.endTime ? `–${r.endTime}` : ""}`,
    },
    {
      key: "gioHV",
      header: "Giờ HV",
      align: "right",
      cell: (r) => formatHours(r.hourForStudent),
    },
    {
      key: "gioGV",
      header: "Giờ GV",
      align: "right",
      cell: (r) => formatHours(r.hourForTeacher),
    },
  ];

  if (canWrite) {
    columns.push({
      key: "actions",
      header: "",
      cell: (r) => (
        <Link
          href={`/buoi-hoc/${r.id}`}
          className="text-sm text-[var(--primary)] hover:underline"
        >
          Sửa
        </Link>
      ),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Buổi học & Điểm danh"
        subtitle={`${total.toLocaleString("vi-VN")} buổi học.`}
        action={
          <div className="flex gap-2">
            <LinkButton href="/diem-danh" variant="outline">
              Điểm danh hàng loạt
            </LinkButton>
            {canWrite && (
              <LinkButton href="/buoi-hoc/moi">+ Thêm buổi học</LinkButton>
            )}
          </div>
        }
      />

      <FilterBar action="/buoi-hoc">
        <FilterField label="Ngày">
          <input
            type="date"
            name="date"
            defaultValue={sp.date ?? ""}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)]"
          />
        </FilterField>
        <FilterField label="Tuần">
          <TextFilter name="week" defaultValue={sp.week} placeholder="VD 12" />
        </FilterField>
        <FilterField label="Tháng">
          <TextFilter name="month" defaultValue={sp.month} placeholder="1-12" />
        </FilterField>
        <FilterField label="Năm">
          <TextFilter name="year" defaultValue={sp.year} placeholder="2026" />
        </FilterField>
        <FilterField label="Giáo viên">
          <SelectFilter
            name="teacherId"
            defaultValue={sp.teacherId}
            options={[
              { value: "", label: "Tất cả GV" },
              ...teachers.map((t) => ({ value: String(t.id), label: t.name })),
            ]}
          />
        </FilterField>
        <FilterField label="Lớp">
          <TextFilter name="grade" defaultValue={sp.grade} placeholder="Lớp" />
        </FilterField>
      </FilterBar>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        emptyTitle="Không có buổi học phù hợp"
        footer={
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            basePath="/buoi-hoc"
            query={query}
          />
        }
      />
    </div>
  );
}
