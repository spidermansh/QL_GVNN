"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  requireRole,
  checkRole,
  PERMISSIONS,
  ForbiddenError,
  UnauthenticatedError,
} from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";

export interface PaymentFormState {
  error?: string;
}

const PAYMENT_TYPES = ["THU", "HOAN", "DIEUCHINH"] as const;

function authMessage(e: unknown): string {
  if (e instanceof ForbiddenError || e instanceof UnauthenticatedError) {
    return e.message;
  }
  throw e;
}

interface Parsed {
  studentId: number;
  date: Date;
  month: number;
  year: number;
  amount: number;
  type: string;
  method: string | null;
  note: string | null;
  error?: string;
}

function parsePaymentForm(formData: FormData): Parsed | { error: string } {
  const studentId = Number(formData.get("studentId"));
  if (!studentId) return { error: "Vui lòng chọn học viên." };

  const typeRaw = String(formData.get("type") || "THU").trim();
  const type = (PAYMENT_TYPES as readonly string[]).includes(typeRaw)
    ? typeRaw
    : "THU";

  const amount = Math.round(Number(formData.get("amount")));
  if (!Number.isFinite(amount) || amount === 0) {
    return { error: "Số tiền phải khác 0." };
  }
  // B4: THU luôn dương; HOAN/DIEUCHINH cho phép âm (giảm số dư).
  if (type === "THU" && amount < 0) {
    return { error: "Khoản THU phải là số dương." };
  }

  const dateStr = String(formData.get("date") || "").trim();
  const date = dateStr ? new Date(dateStr + "T00:00:00") : new Date();
  if (Number.isNaN(date.getTime())) {
    return { error: "Ngày không hợp lệ." };
  }

  // Tháng ghi nhận: cho phép chọn riêng, mặc định theo ngày.
  const monthStr = String(formData.get("month") || "").trim();
  const yearStr = String(formData.get("year") || "").trim();
  const month = monthStr ? Number(monthStr) : date.getMonth() + 1;
  const year = yearStr ? Number(yearStr) : date.getFullYear();

  const method = String(formData.get("method") || "").trim() || null;
  const note = String(formData.get("note") || "").trim() || null;

  return { studentId, date, month, year, amount, type, method, note };
}

export async function createPayment(
  _prev: PaymentFormState,
  formData: FormData,
): Promise<PaymentFormState> {
  let user;
  try {
    user = await requireRole(PERMISSIONS.paymentWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const parsed = parsePaymentForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const created = await prisma.payment.create({
    data: {
      studentId: parsed.studentId,
      date: parsed.date,
      month: parsed.month,
      year: parsed.year,
      amount: parsed.amount,
      type: parsed.type,
      method: parsed.method,
      note: parsed.note,
      collectedByUserId: user.userId,
    },
  });
  await writeAudit("Payment", created.id, "CREATE", {
    studentId: parsed.studentId,
    amount: parsed.amount,
    type: parsed.type,
  });
  revalidatePath("/thu-hoc-phi");
  revalidatePath(`/hoc-vien/${parsed.studentId}`);
  redirect("/thu-hoc-phi");
}

export async function updatePayment(
  _prev: PaymentFormState,
  formData: FormData,
): Promise<PaymentFormState> {
  try {
    await requireRole(PERMISSIONS.paymentWrite);
  } catch (e) {
    return { error: authMessage(e) };
  }
  const id = Number(formData.get("id"));
  if (!id) return { error: "Thiếu mã khoản thu." };
  const parsed = parsePaymentForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  await prisma.payment.update({
    where: { id },
    data: {
      studentId: parsed.studentId,
      date: parsed.date,
      month: parsed.month,
      year: parsed.year,
      amount: parsed.amount,
      type: parsed.type,
      method: parsed.method,
      note: parsed.note,
    },
  });
  await writeAudit("Payment", id, "UPDATE", {
    studentId: parsed.studentId,
    amount: parsed.amount,
    type: parsed.type,
  });
  revalidatePath("/thu-hoc-phi");
  revalidatePath(`/hoc-vien/${parsed.studentId}`);
  redirect("/thu-hoc-phi");
}

export async function deletePayment(formData: FormData): Promise<void> {
  const user = await checkRole(PERMISSIONS.paymentWrite);
  if (!user) return; // A7: không đủ quyền -> bỏ qua, không ném lỗi trần
  const id = Number(formData.get("id"));
  if (!id) return;
  const p = await prisma.payment.findUnique({ where: { id } });
  await prisma.payment.delete({ where: { id } });
  await writeAudit("Payment", id, "DELETE", p ? { amount: p.amount, type: p.type } : undefined);
  revalidatePath("/thu-hoc-phi");
  if (p) revalidatePath(`/hoc-vien/${p.studentId}`);
  redirect("/thu-hoc-phi");
}
