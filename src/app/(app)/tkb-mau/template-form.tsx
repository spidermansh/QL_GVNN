"use client";

import { useActionState } from "react";
import { Autocomplete } from "@/components/autocomplete";
import { FormField, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import type { TemplateFormState } from "@/app/actions/schedule";

interface Option {
  value: string;
  label: string;
}

interface TemplateInit {
  id?: number;
  studentId?: number | null;
  classId?: number | null;
  teacherId?: number;
  dayOfWeek?: number;
  startTime?: string;
  durationMin?: number;
  grade?: string | null;
}

const DOW = [
  { v: 1, label: "Thứ 2" },
  { v: 2, label: "Thứ 3" },
  { v: 3, label: "Thứ 4" },
  { v: 4, label: "Thứ 5" },
  { v: 5, label: "Thứ 6" },
  { v: 6, label: "Thứ 7" },
  { v: 0, label: "Chủ nhật" },
];

export function TemplateForm({
  action,
  initial,
  submitLabel,
  teacherOptions,
  studentOptions,
  classOptions,
  onDone,
}: {
  action: (
    prev: TemplateFormState,
    fd: FormData,
  ) => Promise<TemplateFormState>;
  initial?: TemplateInit;
  submitLabel: string;
  teacherOptions: Option[];
  studentOptions: Option[];
  classOptions: Option[];
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    TemplateFormState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      <FormField label="Giáo viên" required>
        <Autocomplete
          name="teacherId"
          listId="tmpl-teacher"
          options={teacherOptions}
          placeholder="Gõ tên GV..."
          required
          defaultValue={
            initial?.teacherId ? String(initial.teacherId) : undefined
          }
        />
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Học viên (1 HV)" hint="Chọn HV hoặc lớp">
          <Autocomplete
            name="studentId"
            listId="tmpl-student"
            options={studentOptions}
            placeholder="Gõ tên HV..."
            defaultValue={
              initial?.studentId ? String(initial.studentId) : undefined
            }
          />
        </FormField>
        <FormField label="Hoặc theo lớp">
          <Select name="classId" defaultValue={initial?.classId ?? ""}>
            <option value="">— Không theo lớp —</option>
            {classOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <FormField label="Thứ" required>
          <Select name="dayOfWeek" defaultValue={initial?.dayOfWeek ?? 1}>
            {DOW.map((d) => (
              <option key={d.v} value={d.v}>
                {d.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Giờ bắt đầu" required>
          <input
            type="time"
            name="startTime"
            required
            defaultValue={initial?.startTime ?? "08:00"}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </FormField>
        <FormField label="Thời lượng (phút)" required>
          <input
            type="number"
            name="durationMin"
            min={5}
            step={5}
            required
            defaultValue={initial?.durationMin ?? 30}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
          />
        </FormField>
      </div>

      <FormField label="Lớp (ghi chú hiển thị)">
        <input
          name="grade"
          defaultValue={initial?.grade ?? ""}
          className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
        />
      </FormField>

      {state.error && (
        <p className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" loading={pending}>
          {submitLabel}
        </Button>
        {onDone && (
          <Button type="button" variant="outline" onClick={onDone}>
            Hủy
          </Button>
        )}
      </div>
    </form>
  );
}
