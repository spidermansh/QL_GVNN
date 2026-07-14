import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate } from "@/lib/format";
import { currentWeek } from "@/lib/queries";
import { batchAttendance } from "@/app/actions/sessions";
import { AttendanceEditor, type AttendRow } from "./attendance-editor";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface SP {
  mode?: string; // "date" | "week"
  date?: string;
  week?: string;
  toast?: string;
}

export default async function DiemDanhPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const canWrite = can(user?.role, PERMISSIONS.sessionWrite);

  const mode = sp.mode === "week" ? "week" : "date";
  const week = sp.week ? Number(sp.week) : currentWeek();
  const date = sp.date ?? new Date().toISOString().slice(0, 10);

  const where: Prisma.SessionWhereInput = {};
  if (mode === "week") {
    where.week = week;
  } else {
    const d = new Date(date + "T00:00:00");
    if (!Number.isNaN(d.getTime())) {
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      where.date = { gte: d, lt: next };
    }
  }

  const sessions = await prisma.session.findMany({
    where,
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    select: {
      id: true,
      date: true,
      startTime: true,
      teacher: { select: { name: true } },
      grade: true,
      students: {
        select: {
          id: true,
          attended: true,
          score: true,
          student: { select: { displayKey: true } },
        },
      },
    },
  });

  const rows: AttendRow[] = [];
  for (const s of sessions) {
    const label = `${formatDate(s.date)} ${s.startTime ?? ""} · ${s.teacher.name}${s.grade ? ` · ${s.grade}` : ""}`;
    for (const ss of s.students) {
      rows.push({
        ssId: ss.id,
        sessionLabel: label,
        studentLabel: ss.student.displayKey,
        attended: ss.attended,
        score: ss.score,
      });
    }
  }

  const redirectTo =
    mode === "week"
      ? `/diem-danh?mode=week&week=${week}`
      : `/diem-danh?mode=date&date=${date}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Điểm danh hàng loạt"
        subtitle="Chọn ngày hoặc tuần, tích điểm danh & nhập điểm rồi lưu 1 lần."
      />

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Chế độ</span>
          <select
            name="mode"
            defaultValue={mode}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          >
            <option value="date">Theo ngày</option>
            <option value="week">Theo tuần</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Ngày</span>
          <input
            type="date"
            name="date"
            defaultValue={date}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Tuần</span>
          <input
            type="number"
            name="week"
            min={1}
            defaultValue={week}
            className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
        >
          Xem
        </button>
        <p className="ml-2 self-center text-sm text-[var(--muted)]">
          {rows.length} lượt điểm danh
        </p>
      </form>

      <AttendanceEditor
        rows={rows}
        action={batchAttendance}
        redirectTo={redirectTo}
        toast={sp.toast ?? null}
        canWrite={canWrite}
      />
    </div>
  );
}
