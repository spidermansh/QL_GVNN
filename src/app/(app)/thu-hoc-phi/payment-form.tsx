"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { PaymentFormState } from "@/app/actions/payments";
import { Autocomplete } from "@/components/autocomplete";

interface Option {
  value: string;
  label: string;
}

interface PaymentInit {
  id?: number;
  studentId?: number;
  date?: string;
  month?: number;
  year?: number;
  amount?: number;
  type?: string | null;
  method?: string | null;
  note?: string | null;
}

interface Props {
  action: (
    prev: PaymentFormState,
    formData: FormData,
  ) => Promise<PaymentFormState>;
  initial?: PaymentInit;
  submitLabel: string;
  studentOptions: Option[];
}

const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

const METHODS = ["Tiền mặt", "Chuyển khoản", "Khác"];

export function PaymentForm({
  action,
  initial,
  submitLabel,
  studentOptions,
}: Props) {
  const [state, formAction, pending] = useActionState<
    PaymentFormState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="max-w-xl space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      <div className="block text-sm font-medium text-slate-700">
        Học viên
        <div className="mt-1">
          <Autocomplete
            name="studentId"
            listId="payment-student-list"
            options={studentOptions}
            placeholder="Gõ tên / mã HV..."
            required
            defaultValue={
              initial?.studentId ? String(initial.studentId) : undefined
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Loại khoản
          <select
            name="type"
            defaultValue={initial?.type ?? "THU"}
            className={inputCls}
          >
            <option value="THU">Thu học phí</option>
            <option value="HOAN">Hoàn tiền</option>
            <option value="DIEUCHINH">Điều chỉnh</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Số tiền (VND)
          <input
            name="amount"
            type="number"
            step={1000}
            required
            defaultValue={initial?.amount ?? ""}
            className={inputCls}
          />
          <span className="mt-0.5 block text-xs text-slate-400">
            HOÀN/ĐIỀU CHỈNH có thể nhập số âm để giảm số dư.
          </span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Ngày thu
          <input
            type="date"
            name="date"
            defaultValue={initial?.date ?? ""}
            className={inputCls}
          />
        </label>
        <div />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <label className="block text-sm font-medium text-slate-700">
          Tháng ghi nhận
          <input
            name="month"
            type="number"
            min={1}
            max={12}
            defaultValue={initial?.month ?? ""}
            placeholder="theo ngày"
            className={inputCls}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Năm ghi nhận
          <input
            name="year"
            type="number"
            defaultValue={initial?.year ?? ""}
            placeholder="theo ngày"
            className={inputCls}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Phương thức
          <input
            name="method"
            list="method-list"
            defaultValue={initial?.method ?? ""}
            className={inputCls}
          />
          <datalist id="method-list">
            {METHODS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Ghi chú
        <textarea
          name="note"
          rows={2}
          defaultValue={initial?.note ?? ""}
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
          href="/thu-hoc-phi"
          className="rounded-lg border border-slate-300 px-4 py-2 text-slate-600 transition hover:bg-slate-50"
        >
          Hủy
        </Link>
      </div>
    </form>
  );
}
