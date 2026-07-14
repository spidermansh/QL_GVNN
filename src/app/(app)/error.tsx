"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <span className="text-4xl" aria-hidden="true">
        ⚠️
      </span>
      <h2 className="mt-4 text-xl font-semibold text-[var(--foreground)]">
        Đã xảy ra lỗi
      </h2>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        {error.message || "Có lỗi không mong muốn. Vui lòng thử lại."}
      </p>
      <div className="mt-6">
        <Button onClick={reset}>Thử lại</Button>
      </div>
    </div>
  );
}
