import { TableSkeleton } from "@/components/ui/feedback";

export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-md bg-[var(--surface-2)]" />
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <TableSkeleton rows={8} />
      </div>
    </div>
  );
}
