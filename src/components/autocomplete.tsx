"use client";

import { useRef, useState } from "react";

interface Option {
  value: string; // giá trị gửi đi (thường là id)
  label: string; // hiển thị + gõ tìm
}

interface Props {
  name: string;
  options: Option[];
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  listId: string;
}

/**
 * Autocomplete đơn giản dùng <datalist> — người dùng gõ tên, chọn gợi ý.
 * Trường ẩn `name` lưu VALUE (id) tương ứng label đã chọn.
 */
export function Autocomplete({
  name,
  options,
  placeholder,
  required,
  defaultValue,
  listId,
}: Props) {
  const initial = options.find((o) => o.value === defaultValue);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initial?.label ?? "");

  return (
    <>
      <input
        type="text"
        list={listId}
        value={text}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        onChange={(e) => {
          const val = e.target.value;
          setText(val);
          const match = options.find((o) => o.label === val);
          if (hiddenRef.current) {
            hiddenRef.current.value = match ? match.value : "";
          }
        }}
      />
      <input
        ref={hiddenRef}
        type="hidden"
        name={name}
        defaultValue={initial?.value ?? ""}
      />
      <datalist id={listId}>
        {options.map((o) => (
          <option key={o.value} value={o.label} />
        ))}
      </datalist>
    </>
  );
}
