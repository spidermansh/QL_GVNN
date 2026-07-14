"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { StudentFormState } from "@/app/actions/students";
import { STATUS_OPTIONS } from "@/lib/status-label";

interface StudentInit {
  id?: number;
  nameVi?: string | null;
  nameEn?: string | null;
  displayKey?: string;
  grade?: string | null;
  zaloGroup?: string | null;
  status?: string;
}

interface Props {
  action: (
    prev: StudentFormState,
    formData: FormData,
  ) => Promise<StudentFormState>;
  initial?: StudentInit;
  submitLabel: string;
  gradeOptions: string[];
}

const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export function StudentForm({
  action,
  initial,
  submitLabel,
  gradeOptions,
}: Props) {
  const [state, formAction, pending] = useActionState<
    StudentFormState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="max-w-xl space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Tên tiếng Việt
          <input
            name="nameVi"
            defaultValue={initial?.nameVi ?? ""}
            className={inputCls}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Tên tiếng Anh
          <input
            name="nameEn"
            defaultValue={initial?.nameEn ?? ""}
            className={inputCls}
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        Khóa hiển thị (VI - EN)
        <input
          name="displayKey"
          defaultValue={initial?.displayKey ?? ""}
          placeholder="Tự ghép từ tên nếu để trống"
          className={inputCls}
        />
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Lớp
          <input
            name="grade"
            defaultValue={initial?.grade ?? ""}
            list="grade-options"
            className={inputCls}
          />
          <datalist id="grade-options">
            {gradeOptions.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Trạng thái
          <select
            name="status"
            defaultValue={initial?.status ?? "ACTIVE"}
            className={inputCls}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        Nhóm Zalo
        <input
          name="zaloGroup"
          defaultValue={initial?.zaloGroup ?? ""}
          className={inputCls}
        />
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
          href="/hoc-vien"
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-600 transition hover:bg-slate-50"
        >
          Hủy
        </Link>
      </div>
    </form>
  );
}
