import Link from "next/link";
import {
  getFeeAlerts,
  getAbsenceAlerts,
  currentWeek,
} from "@/lib/queries";
import { formatVND, formatHours } from "@/lib/format";

export const dynamic = "force-dynamic";

interface SP {
  tab?: string;
  week?: string;
}

export default async function AlertPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const tab = sp.tab === "hoc-phi" ? "hoc-phi" : "nghi";
  const weekN = sp.week ? Number(sp.week) : currentWeek();

  const [feeAlerts, absenceAlerts] = await Promise.all([
    getFeeAlerts(),
    getAbsenceAlerts(weekN),
  ]);

  const absenceRed = absenceAlerts.filter((a) => a.muc === "do");
  const feeRed = feeAlerts.filter((a) => a.muc === "do");

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">Cảnh báo</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Nghỉ 3 tuần liên tiếp · Hết / sắp hết học phí. Tính realtime.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--border)]">
        <TabLink
          active={tab === "nghi"}
          href={`/canh-bao?tab=nghi&week=${weekN}`}
          label={`Nghỉ 3 tuần (${absenceRed.length})`}
        />
        <TabLink
          active={tab === "hoc-phi"}
          href="/canh-bao?tab=hoc-phi"
          label={`Học phí (${feeAlerts.length})`}
        />
      </div>

      {tab === "nghi" ? (
        <AbsenceTab weekN={weekN} alerts={absenceAlerts} />
      ) : (
        <FeeTab alerts={feeAlerts} redCount={feeRed.length} />
      )}
    </div>
  );
}

function TabLink({
  active,
  href,
  label,
}: {
  active: boolean;
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
        active
          ? "border-[var(--primary)] text-[var(--primary)]"
          : "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]"
      }`}
    >
      {label}
    </Link>
  );
}

function AbsenceTab({
  weekN,
  alerts,
}: {
  weekN: number;
  alerts: Awaited<ReturnType<typeof getAbsenceAlerts>>;
}) {
  return (
    <div className="space-y-4">
      <form
        method="get"
        className="flex items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <input type="hidden" name="tab" value="nghi" />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--muted)]">Tuần đang xét (N)</span>
          <input
            name="week"
            type="number"
            min={1}
            defaultValue={weekN}
            className="w-28 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)]"
        >
          Xem
        </button>
        <p className="ml-2 text-sm text-[var(--muted)]">
          So sánh giờ học tuần {weekN}, {weekN - 1}, {weekN - 2}.
        </p>
      </form>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Học viên</th>
              <th className="px-4 py-3 text-right font-medium">Tuần {weekN}</th>
              <th className="px-4 py-3 text-right font-medium">
                Tuần {weekN - 1}
              </th>
              <th className="px-4 py-3 text-right font-medium">
                Tuần {weekN - 2}
              </th>
              <th className="px-4 py-3 font-medium">Cảnh báo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {alerts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted-2)]">
                  Không có học viên nào nghỉ trong các tuần này.
                </td>
              </tr>
            )}
            {alerts.map((a) => (
              <tr
                key={a.studentId}
                className={a.muc === "do" ? "bg-[var(--danger-soft)]" : "bg-[var(--warning-soft)]"}
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/hoc-vien/${a.studentId}`}
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    {a.displayKey}
                  </Link>
                  <span className="ml-1 font-mono text-xs text-[var(--muted-2)]">
                    {a.code}
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-[var(--muted)]">
                  {formatHours(a.wN)}
                </td>
                <td className="px-4 py-3 text-right text-[var(--muted)]">
                  {formatHours(a.wN1)}
                </td>
                <td className="px-4 py-3 text-right text-[var(--muted)]">
                  {formatHours(a.wN2)}
                </td>
                <td className="px-4 py-3">
                  {a.muc === "do" ? (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900 dark:text-red-200">
                      !!! NGHỈ 3 TUẦN LIÊN TIẾP !!!
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                      Nghỉ tuần này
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

function FeeTab({
  alerts,
  redCount,
}: {
  alerts: Awaited<ReturnType<typeof getFeeAlerts>>;
  redCount: number;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        Đỏ = hết học phí (số dư ≤ 0): <b>{redCount}</b> · Vàng = sắp hết (≤
        500.000đ): <b>{alerts.length - redCount}</b>
      </p>
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Học viên</th>
              <th className="px-4 py-3 text-right font-medium">Số dư</th>
              <th className="px-4 py-3 font-medium">Cảnh báo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {alerts.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted-2)]">
                  Không có học viên nào cảnh báo học phí.
                </td>
              </tr>
            )}
            {alerts.map((a) => (
              <tr
                key={a.studentId}
                className={a.muc === "do" ? "bg-[var(--danger-soft)]" : "bg-[var(--warning-soft)]"}
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/hoc-vien/${a.studentId}`}
                    className="font-medium text-[var(--primary)] hover:underline"
                  >
                    {a.displayKey}
                  </Link>
                  <span className="ml-1 font-mono text-xs text-[var(--muted-2)]">
                    {a.code}
                  </span>
                </td>
                <td
                  className={`px-4 py-3 text-right font-medium ${
                    a.muc === "do" ? "text-[var(--danger)]" : "text-[var(--warning)]"
                  }`}
                >
                  {formatVND(a.soDu)}
                </td>
                <td className="px-4 py-3">
                  {a.muc === "do" ? (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-900 dark:text-red-200">
                      HẾT HỌC PHÍ
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                      Sắp hết học phí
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
