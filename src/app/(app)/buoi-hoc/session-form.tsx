"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { SessionFormState } from "@/app/actions/sessions";
import { Autocomplete } from "@/components/autocomplete";

interface Option {
  value: string;
  label: string;
}

interface StudentInit {
  studentId: number;
  attended: boolean;
  score: string | null;
}

interface SessionInit {
  id?: number;
  date?: string; // yyyy-MM-dd
  teacherId?: number;
  grade?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  students?: StudentInit[];
}

interface Props {
  action: (
    prev: SessionFormState,
    formData: FormData,
  ) => Promise<SessionFormState>;
  initial?: SessionInit;
  submitLabel: string;
  teacherOptions: Option[];
  studentOptions: Option[];
  gradeOptions: string[];
  allowDaily?: boolean;
  savedNotice?: boolean;
}

const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

function diffMinutes(start: string, end: string): number {
  const m1 = /^(\d{1,2}):(\d{2})$/.exec(start);
  const m2 = /^(\d{1,2}):(\d{2})$/.exec(end);
  if (!m1 || !m2) return 0;
  const s = Number(m1[1]) * 60 + Number(m1[2]);
  const e = Number(m2[1]) * 60 + Number(m2[2]);
  return e > s ? e - s : 0;
}

export function SessionForm({
  action,
  initial,
  submitLabel,
  teacherOptions,
  studentOptions,
  gradeOptions,
  allowDaily,
  savedNotice,
}: Props) {
  const [state, formAction, pending] = useActionState<
    SessionFormState,
    FormData
  >(action, {});

  const [start, setStart] = useState(initial?.startTime ?? "");
  const [end, setEnd] = useState(initial?.endTime ?? "");
  const mins = diffMinutes(start, end);
  const hours = mins > 0 ? Math.round((mins / 60) * 1000) / 1000 : 0.5;

  const s = initial?.students ?? [];

  return (
    <form action={formAction} className="max-w-2xl space-y-5">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      {savedNotice && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Đã lưu buổi học. Ngày và giáo viên được giữ lại để nhập buổi tiếp
          theo.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Ngày
          <input
            type="date"
            name="date"
            required
            defaultValue={initial?.date ?? ""}
            className={inputCls}
          />
        </label>
        <div className="block text-sm font-medium text-slate-700">
          Giáo viên
          <div className="mt-1">
            <Autocomplete
              name="teacherId"
              listId="teacher-list"
              options={teacherOptions}
              placeholder="Gõ tên GV..."
              required
              defaultValue={
                initial?.teacherId ? String(initial.teacherId) : undefined
              }
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Lớp
          <input
            name="grade"
            list="grade-list"
            defaultValue={initial?.grade ?? ""}
            className={inputCls}
          />
          <datalist id="grade-list">
            {gradeOptions.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Giờ bắt đầu
          <input
            type="time"
            name="startTime"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={inputCls}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Giờ kết thúc
          <input
            type="time"
            name="endTime"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className={inputCls}
          />
        </label>
      </div>

      <p className="text-sm text-slate-500">
        Thời lượng: <b>{mins || "—"}</b> phút → giờ HV & giờ GV ={" "}
        <b>{hours}</b> (tự tính khi lưu; buổi 30 phút = 0.5).
      </p>

      {/* 1-3 học viên */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-700">Học viên (1–3)</p>
        {[1, 2, 3].map((i) => {
          const init = s[i - 1];
          return (
            <div
              key={i}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3"
            >
              <span className="text-sm text-slate-400">HV {i}</span>
              <div className="flex-1">
                <Autocomplete
                  name={`studentId${i}`}
                  listId={`student-list-${i}`}
                  options={studentOptions}
                  placeholder="Gõ tên học viên..."
                  defaultValue={init ? String(init.studentId) : undefined}
                />
              </div>
              <label className="flex items-center gap-1 text-sm text-slate-600">
                <input
                  type="checkbox"
                  name={`attended${i}`}
                  defaultChecked={init ? init.attended : true}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Có mặt
              </label>
              <input
                name={`score${i}`}
                defaultValue={init?.score ?? ""}
                placeholder="Điểm"
                className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
              />
            </div>
          );
        })}
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      {allowDaily && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            name="keepDaily"
            className="h-4 w-4 rounded border-slate-300"
          />
          Nhập theo ngày (giữ ngày + GV sau khi lưu)
        </label>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {pending ? "Đang lưu..." : submitLabel}
        </button>
        <Link
          href="/buoi-hoc"
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-600 transition hover:bg-slate-50"
        >
          Hủy
        </Link>
      </div>
    </form>
  );
}
