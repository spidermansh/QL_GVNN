"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Modal } from "./modal";
import { Button } from "./button";

/**
 * Nút mở hộp xác nhận đẹp (thay window.confirm) rồi submit 1 Server Action.
 * Truyền action (void) + hiddenFields; xác nhận mới chạy.
 */
export function ConfirmDialog({
  action,
  hiddenFields = {},
  title = "Xác nhận",
  message,
  confirmLabel = "Xóa",
  triggerLabel = "Xóa",
  triggerClassName,
  tone = "danger",
}: {
  action: (formData: FormData) => void | Promise<void>;
  hiddenFields?: Record<string, string | number>;
  title?: string;
  message: ReactNode;
  confirmLabel?: string;
  triggerLabel?: string;
  triggerClassName?: string;
  tone?: "danger" | "primary";
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    const fd = new FormData();
    for (const [k, v] of Object.entries(hiddenFields)) {
      fd.append(k, String(v));
    }
    startTransition(async () => {
      await action(fd);
      setOpen(false);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          triggerClassName ??
          "rounded-lg border border-[var(--danger)] px-3 py-1.5 text-sm text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
        }
      >
        {triggerLabel}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              type="button"
            >
              Hủy
            </Button>
            <Button
              variant={tone === "danger" ? "danger" : "primary"}
              size="sm"
              onClick={onConfirm}
              loading={pending}
              type="button"
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {message}
      </Modal>
    </>
  );
}
