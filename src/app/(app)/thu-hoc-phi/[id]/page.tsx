import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { updatePayment } from "@/app/actions/payments";
import { PaymentForm } from "../payment-form";

export const dynamic = "force-dynamic";

function toDateInput(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function EditPaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pid = Number(id);
  const user = await getCurrentUser();
  if (!can(user?.role, PERMISSIONS.paymentWrite)) redirect("/thu-hoc-phi");

  const payment = await prisma.payment.findUnique({ where: { id: pid } });
  if (!payment) notFound();

  const students = await prisma.student.findMany({
    orderBy: { displayKey: "asc" },
    select: { id: true, displayKey: true, code: true },
  });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Sửa khoản thu</h2>
      <PaymentForm
        action={updatePayment}
        submitLabel="Lưu thay đổi"
        studentOptions={students.map((s) => ({
          value: String(s.id),
          label: `${s.displayKey} [${s.code}]`,
        }))}
        initial={{
          id: payment.id,
          studentId: payment.studentId,
          date: toDateInput(payment.date),
          month: payment.month,
          year: payment.year,
          amount: payment.amount,
          type: payment.type,
          method: payment.method,
          note: payment.note,
        }}
      />
    </div>
  );
}
