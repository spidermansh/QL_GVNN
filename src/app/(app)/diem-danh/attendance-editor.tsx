"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToastFromQuery } from "@/components/ui/toast";

export interface AttendRow {
  ssId: number;
  sessionLabel: string; // ngày + giờ + GV
  studentLabel: string;
  attended: boolean;
  score: string | null;
}

/** Bảng điểm danh hàng loạt — lưu 1 lần qua batchAttendance. */
export function AttendanceEditor({
  rows,
  action,
  redirectTo,
  toast,
  canWrite,
}: {
  rows: AttendRow[];
  action: (fd: FormData) => void | Promise<void>;
  redirectTo: string;
  toast: string | null;
  canWrite: boolean;
}) {
  const [items, setItems] = useState(rows);

  function toggle(ssId: number) {
    setItems((cur) =>
      cur.map((r) => (r.ssId === ssId ? { ...r, attended: !r.attended } : r)),
    );
  }
  function setScore(ssId: number, score: string) {
    setItems((cur) =>
      cur.map((r) => (r.ssId === ssId ? { ...r, score } : r)),
    );
  }

  const ids = items.map((r) => r.ssId).join(",");

  return (
    <form action={action} className="space-y-4">
      <ToastFromQuery message={toast} />
      <input type="hidden" name="ids" value={ids} />
      <input type="hidden" name="redirectTo" value={redirectTo} />

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-left text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Buổi học</th>
                <th className="px-4 py-3 font-medium">Học viên</th>
                <th className="px-4 py-3 text-center font-medium">Có mặt</th>
                <th className="px-4 py-3 font-medium">Điểm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {items.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-[var(--muted-2)]"
                  >
                    Không có buổi học nào trong phạm vi đã chọn.
                  </td>
                </tr>
              )}
              {items.map((r) => (
                <tr key={r.ssId} className="hover:bg-[var(--surface-2)]">
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {r.sessionLabel}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                    {r.studentLabel}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      name={`att_${r.ssId}`}
                      checked={r.attended}
                      onChange={() => toggle(r.ssId)}
                      disabled={!canWrite}
                      className="h-4 w-4 rounded border-[var(--border-strong)]"
                      aria-label={`Điểm danh ${r.studentLabel}`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      name={`score_${r.ssId}`}
                      value={r.score ?? ""}
                      onChange={(e) => setScore(r.ssId, e.target.value)}
                      disabled={!canWrite}
                      placeholder="—"
                      className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 text-[var(--foreground)]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {canWrite && items.length > 0 && (
        <div className="flex justify-end">
          <Button type="submit">Lưu điểm danh ({items.length} lượt)</Button>
        </div>
      )}
    </form>
  );
}
