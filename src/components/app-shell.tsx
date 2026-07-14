"use client";

import { useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { ToastProvider } from "@/components/ui/toast";

interface Props {
  name: string;
  role: string;
  alertCount: number;
  children: React.ReactNode;
}

/** Khung ứng dụng có sidebar responsive (ẩn/hiện ở mobile qua hamburger). */
export function AppShell({ name, role, alertCount, children }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ToastProvider>
      <div className="flex h-screen overflow-hidden bg-[var(--background)]">
        {/* Overlay mobile */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar: cố định ở desktop, trượt vào ở mobile */}
        <div
          className={`fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 md:static md:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Sidebar
            alertCount={alertCount}
            onNavigate={() => setMobileOpen(false)}
          />
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar
            name={name}
            role={role}
            alertCount={alertCount}
            onMenuClick={() => setMobileOpen(true)}
          />
          <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
