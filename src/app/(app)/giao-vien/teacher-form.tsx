"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { TeacherFormState } from "@/app/actions/teachers";

interface TeacherInit {
  id?: number;
  name?: string;
  note?: string | null;
  active?: boolean;
}

interface Props {
  action: (
    prev: TeacherFormState,
    formData: FormData,
  ) => Promise<TeacherFormState>;
  initial?: TeacherInit;
  submitLabel: string;
}

const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export function TeacherForm({ action, initial, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<
    TeacherFormState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="max-w-xl space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <label className="block text-sm font-medium text-slate-700">
        Tên giáo viên
        <input
          name="name"
          defaultValue={initial?.name ?? ""}
          required
          className={inputCls}
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Ghi chú
        <textarea
          name="note"
          defaultValue={initial?.note ?? ""}
          rows={3}
          className={inputCls}
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          name="active"
          defaultChecked={initial?.active ?? true}
          className="h-4 w-4 rounded border-slate-300"
        />
        Đang dạy
      </label>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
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
          href="/giao-vien"
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-600 transition hover:bg-slate-50"
        >
          Hủy
        </Link>
      </div>
    </form>
  );
}
