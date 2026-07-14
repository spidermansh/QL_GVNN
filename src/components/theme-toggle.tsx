"use client";

import { useSyncExternalStore } from "react";

/** Đăng ký lắng nghe thay đổi class .dark trên <html>. */
function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => obs.disconnect();
}

function getIsDark() {
  return document.documentElement.classList.contains("dark");
}

/** Nút chuyển dark/light — lưu localStorage, cập nhật class .dark trên <html>. */
export function ThemeToggle() {
  // Client store: đọc trạng thái .dark thực tế; server render trả false (hiển thị icon trung tính).
  const dark = useSyncExternalStore(subscribe, getIsDark, () => false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  function toggle() {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    if (next) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={dark ? "Giao diện sáng" : "Giao diện tối"}
      className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-lg transition hover:bg-[var(--surface-2)]"
    >
      {mounted ? (dark ? "☀️" : "🌙") : "🌓"}
    </button>
  );
}
