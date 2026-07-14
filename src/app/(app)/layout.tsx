import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAlertCounts } from "@/lib/queries";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  // Middleware đã chặn, đây là lớp bảo vệ thứ hai.
  if (!user) redirect("/login");

  const alerts = await getAlertCounts();

  return (
    <AppShell name={user.name} role={user.role} alertCount={alerts.total}>
      {children}
    </AppShell>
  );
}
