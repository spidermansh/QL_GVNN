import type { ComponentProps, ReactNode } from "react";

const inputCls =
  "w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)] disabled:opacity-60";

/** Bọc 1 trường form: label + control + lỗi inline. */
export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[var(--foreground)]"
      >
        {label}
        {required && <span className="ml-0.5 text-[var(--danger)]">*</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="text-xs text-[var(--muted-2)]">{hint}</p>
      )}
      {error && (
        <p className="text-xs text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({
  className = "",
  ...rest
}: ComponentProps<"input">) {
  return <input {...rest} className={`${inputCls} ${className}`} />;
}

export function Textarea({
  className = "",
  ...rest
}: ComponentProps<"textarea">) {
  return <textarea {...rest} className={`${inputCls} ${className}`} />;
}

export function Select({
  className = "",
  children,
  ...rest
}: ComponentProps<"select">) {
  return (
    <select {...rest} className={`${inputCls} ${className}`}>
      {children}
    </select>
  );
}

export { inputCls };
