import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { createPayment } from "@/app/actions/payments";
import { PaymentForm } from "../payment-form";

export const dynamic = "force-dynamic";

export default async function NewPaymentPage() {
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.paymentWrite)) redirect("/thu-hoc-phi");

  const students = await prisma.student.findMany({
    orderBy: { displayKey: "asc" },
    select: { id: true, displayKey: true, code: true },
  });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Ghi nhận thu học phí</h2>
      <p className="text-sm text-slate-500">
        Người thu được ghi nhận là tài khoản đang đăng nhập.
      </p>
      <PaymentForm
        action={createPayment}
        submitLabel="Ghi nhận"
        studentOptions={students.map((s) => ({
          value: String(s.id),
          label: `${s.displayKey} [${s.code}]`,
        }))}
      />
    </div>
  );
}
