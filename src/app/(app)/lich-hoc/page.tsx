import Link from "next/link";
import { getWeekSchedule, getWeekBounds, currentWeek } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { weekStartDate } from "@/lib/datetime";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { generateFromTemplates } from "@/app/actions/schedule";
import { ToastFromQuery } from "@/components/ui/toast";
import { WeekNav } from "./week-nav";

export const dynamic = "force-dynamic";

// Cột: T2..CN (getDay: 1..6, 0). Sắp theo thứ tự học.
const DAY_COLS = [
  { dow: 1, label: "T2" },
  { dow: 2, label: "T3" },
  { dow: 3, label: "T4" },
  { dow: 4, label: "T5" },
  { dow: 5, label: "T6" },
  { dow: 6, label: "T7" },
  { dow: 0, label: "CN" },
];

function dateOfDow(weekStart: Date, dow: number): Date {
  // weekStart là Thứ Hai (getDay=1). Offset: dow=1->0, 2->1,... 0(CN)->6
  const offset = dow === 0 ? 6 : dow - 1;
  const d = new Date(weekStart);
  d.setDate(d.getDate() + offset);
  return d;
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; toast?: string }>;
}) {
  const sp = await searchParams;
  const bounds = await getWeekBounds();
  const week = sp.week ? Number(sp.week) : currentWeek();

  const [schedule, user] = await Promise.all([
    getWeekSchedule(week),
    getCurrentUser(),
  ]);
  const canWrite = can(user?.role, PERMISSIONS.sessionWrite);

  const weekStart = weekStartDate(week);

  // Tập khung giờ (start-end) xuất hiện trong tuần, sắp tăng dần.
  const slotSet = new Set<string>();
  for (const s of schedule.sessions) {
    slotSet.add(`${s.startTime ?? "??"}|${s.endTime ?? ""}`);
  }
  const slots = [...slotSet].sort((a, b) => a.localeCompare(b));

  // Map ô: `${slot}|${dow}` -> sessions
  const cellMap = new Map<string, typeof schedule.sessions>();
  for (const s of schedule.sessions) {
    const slot = `${s.startTime ?? "??"}|${s.endTime ?? ""}`;
    const key = `${slot}#${s.dow}`;
    if (!cellMap.has(key)) cellMap.set(key, []);
    cellMap.get(key)!.push(s);
  }

  const hasConflict = schedule.sessions.some(
    (s) => s.conflictTeacher || s.conflictStudent,
  );

  return (
    <div className="space-y-4">
      <ToastFromQuery message={sp.toast ?? null} />
      <PageHeader
        title="Lịch học tuần"
        subtitle={`Tuần ${week} · ${formatDate(weekStart)} – ${formatDate(dateOfDow(weekStart, 0))} · ${schedule.total} buổi`}
        action={
          <div className="flex items-center gap-2">
            <WeekNav
              disabled={week <= bounds.min}
              target={week - 1}
              label="‹ Tuần trước"
            />
            <form method="get" className="flex items-center gap-1">
              <input
                name="week"
                type="number"
                min={bounds.min}
                max={bounds.max}
                defaultValue={week}
                className="w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1.5 text-sm text-[var(--foreground)]"
              />
              <button
                type="submit"
                className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
              >
                Đi
              </button>
            </form>
            <WeekNav
              disabled={week >= bounds.max}
              target={week + 1}
              label="Tuần sau ›"
            />
          </div>
        }
      />

      {canWrite && (
        <form
          action={generateFromTemplates}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
        >
          <input type="hidden" name="fromWeek" value={week} />
          <input type="hidden" name="toWeek" value={week} />
          <input type="hidden" name="redirectTo" value={`/lich-hoc?week=${week}`} />
          <span className="text-sm text-[var(--muted)]">
            Sinh buổi tuần {week} từ TKB mẫu (bỏ qua buổi đã có):
          </span>
          <button
            type="submit"
            className="rounded-lg border border-[var(--primary)] px-3 py-1.5 text-sm font-medium text-[var(--primary)] transition hover:bg-[var(--primary-soft)]"
          >
            Sinh tuần này từ TKB mẫu
          </button>
        </form>
      )}

      {hasConflict && (
        <p className="rounded-lg bg-[var(--warning-soft)] px-4 py-2 text-sm text-[var(--warning)]">
          ⚠ Có buổi trùng lịch (cùng GV hoặc cùng HV cùng khung giờ) — ô tô viền
          cam.
        </p>
      )}

      {schedule.total === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-[var(--muted-2)]">
          Không có buổi học trong tuần {week}.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-[var(--surface-2)] text-[var(--muted)]">
              <tr>
                <th className="w-28 border-b border-[var(--border)] px-3 py-3 text-left font-medium">
                  Khung giờ
                </th>
                {DAY_COLS.map((c) => (
                  <th
                    key={c.dow}
                    className="border-b border-l border-[var(--border)] px-3 py-3 text-left font-medium"
                  >
                    {c.label}
                    <span className="ml-1 text-xs font-normal text-[var(--muted-2)]">
                      {formatDate(dateOfDow(weekStart, c.dow)).slice(0, 5)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => {
                const [start, end] = slot.split("|");
                return (
                  <tr key={slot} className="align-top">
                    <td className="border-b border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--muted)]">
                      {start === "??" ? "—" : start}
                      {end ? <br /> : null}
                      {end ? (
                        <span className="text-[var(--muted-2)]">{end}</span>
                      ) : null}
                    </td>
                    {DAY_COLS.map((c) => {
                      const cell = cellMap.get(`${slot}#${c.dow}`) ?? [];
                      return (
                        <td
                          key={c.dow}
                          className="border-b border-l border-[var(--border)] px-2 py-2"
                        >
                          <div className="flex flex-col gap-1">
                            {cell.map((s) => {
                              const conflict =
                                s.conflictTeacher || s.conflictStudent;
                              return (
                                <div
                                  key={s.id}
                                  className={`rounded-lg border p-2 text-xs ${
                                    conflict
                                      ? "border-[var(--warning)] bg-[var(--warning-soft)]"
                                      : "border-[var(--border)] bg-[var(--surface-2)]"
                                  }`}
                                >
                                  <p className="font-semibold text-[var(--foreground)]">
                                    {s.teacherName}
                                  </p>
                                  {s.grade && (
                                    <p className="text-[var(--muted)]">
                                      {s.grade}
                                    </p>
                                  )}
                                  <p className="text-[var(--muted)]">
                                    {s.students.join(", ")}
                                  </p>
                                  {canWrite && (
                                    <Link
                                      href={`/buoi-hoc/${s.id}`}
                                      className="text-[var(--primary)] hover:underline"
                                    >
                                      Sửa
                                    </Link>
                                  )}
                                  {conflict && (
                                    <p className="mt-1 font-medium text-[var(--warning)]">
                                      {s.conflictTeacher ? "Trùng GV" : ""}
                                      {s.conflictTeacher && s.conflictStudent
                                        ? " · "
                                        : ""}
                                      {s.conflictStudent ? "Trùng HV" : ""}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
