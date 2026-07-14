"use client";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface Props {
  action: (formData: FormData) => void | Promise<void>;
  hiddenFields?: Record<string, string | number>;
  confirmMessage: string;
  label?: string;
  className?: string;
}

/**
 * Nút submit form có hộp thoại xác nhận (đẹp) trước khi chạy Server Action.
 * Nay bọc ConfirmDialog (thay window.confirm) — mọi call site cũ tự nâng cấp.
 */
export function ConfirmSubmit({
  action,
  hiddenFields = {},
  confirmMessage,
  label = "Xóa",
  className,
}: Props) {
  return (
    <ConfirmDialog
      action={action}
      hiddenFields={hiddenFields}
      title="Xác nhận"
      message={confirmMessage}
      confirmLabel={label}
      triggerLabel={label}
      triggerClassName={className}
    />
  );
}
