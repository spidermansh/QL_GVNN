"use client";

import { useState } from "react";
import { Table, type Column } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge, StatusPill } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastFromQuery } from "@/components/ui/toast";
import { TemplateForm } from "./template-form";
import {
  createTemplate,
  updateTemplate,
  deleteTemplate,
  toggleTemplate,
  generateFromTemplates,
} from "@/app/actions/schedule";

interface Option {
  value: string;
  label: string;
}

export interface TemplateRow {
  id: number;
  teacherName: string;
  target: string;
  dayLabel: string;
  startTime: string;
  durationMin: number;
  grade: string | null;
  active: boolean;
  studentId: number | null;
  classId: number | null;
  teacherId: number;
  dayOfWeek: number;
}

export function TkbManager({
  rows,
  canWrite,
  currentWeek,
  toast,
  teacherOptions,
  studentOptions,
  classOptions,
}: {
  rows: TemplateRow[];
  canWrite: boolean;
  currentWeek: number;
  toast: string | null;
  teacherOptions: Option[];
  studentOptions: Option[];
  classOptions: Option[];
}) {
  const [editing, setEditing] = useState<TemplateRow | null>(null);
  const [creating, setCreating] = useState(false);

  const columns: Column<TemplateRow>[] = [
    { key: "teacher", header: "Giáo viên", cell: (r) => r.teacherName },
    { key: "target", header: "HV / Lớp", cell: (r) => r.target },
    { key: "dow", header: "Thứ", cell: (r) => r.dayLabel },
    { key: "time", header: "Giờ", cell: (r) => r.startTime },
    {
      key: "dur",
      header: "Phút",
      align: "right",
      cell: (r) => String(r.durationMin),
    },
    {
      key: "active",
      header: "Trạng thái",
      cell: (r) =>
        r.active ? (
          <StatusPill tone="success" label="Hoạt động" />
        ) : (
          <Badge tone="neutral">Tắt</Badge>
        ),
    },
  ];

  if (canWrite) {
    columns.push({
      key: "actions",
      header: "",
      cell: (r) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing(r)}
            className="text-sm text-[var(--primary)] hover:underline"
          >
            Sửa
          </button>
          <form action={toggleTemplate}>
            <input type="hidden" name="id" value={r.id} />
            <button
              type="submit"
              className="text-sm text-[var(--muted)] hover:underline"
            >
              {r.active ? "Tắt" : "Bật"}
            </button>
          </form>
          <ConfirmDialog
            action={deleteTemplate}
            hiddenFields={{ id: r.id }}
            triggerLabel="Xóa"
            triggerClassName="text-sm text-[var(--danger)] hover:underline"
            title="Xóa khung lịch mẫu"
            message="Xóa khung lịch này? Không ảnh hưởng buổi đã sinh trước đó."
          />
        </div>
      ),
    });
  }

  return (
    <div className="space-y-6">
      <ToastFromQuery message={toast} />

      {canWrite && (
        <GeneratePanel currentWeek={currentWeek} />
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--muted)]">
          {rows.length} khung lịch mẫu
        </p>
        {canWrite && (
          <Button size="sm" onClick={() => setCreating(true)}>
            + Thêm khung lịch
          </Button>
        )}
      </div>

      <Table
        columns={columns}
        rows={rows}
        keyOf={(r) => r.id}
        emptyTitle="Chưa có khung lịch mẫu"
        emptyHint="Thêm khung lịch cố định để tự sinh buổi học hàng tuần."
      />

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Thêm khung lịch mẫu"
      >
        <TemplateForm
          action={createTemplate}
          submitLabel="Tạo"
          teacherOptions={teacherOptions}
          studentOptions={studentOptions}
          classOptions={classOptions}
          onDone={() => setCreating(false)}
        />
      </Modal>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Sửa khung lịch mẫu"
      >
        {editing && (
          <TemplateForm
            action={updateTemplate}
            submitLabel="Lưu"
            teacherOptions={teacherOptions}
            studentOptions={studentOptions}
            classOptions={classOptions}
            initial={editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}

function GeneratePanel({ currentWeek }: { currentWeek: number }) {
  return (
    <form
      action={generateFromTemplates}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div>
        <p className="font-semibold text-[var(--foreground)]">
          Sinh buổi học từ TKB mẫu
        </p>
        <p className="text-sm text-[var(--muted)]">
          Tạo buổi cho khoảng tuần (bỏ qua buổi đã tồn tại).
        </p>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Từ tuần</span>
        <input
          name="fromWeek"
          type="number"
          min={1}
          defaultValue={currentWeek}
          className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[var(--muted)]">Đến tuần</span>
        <input
          name="toWeek"
          type="number"
          min={1}
          defaultValue={currentWeek}
          className="w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)]"
        />
      </label>
      <input type="hidden" name="redirectTo" value="/tkb-mau" />
      <Button type="submit" variant="primary">
        Sinh buổi
      </Button>
    </form>
  );
}
