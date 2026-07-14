import { getCurrentUser } from "@/lib/auth";
import { getPaymentMatrix } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Thoát giá trị cho CSV (bọc ngoặc kép nếu có dấu phẩy/ngoặc/xuống dòng). */
function csvCell(v: string | number): string {
  const s = String(v);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Chưa đăng nhập", { status: 401 });
  }

  const matrix = await getPaymentMatrix();

  const header = [
    "Mã HV",
    "Học viên",
    ...matrix.months.map((m) => `${String(m.month).padStart(2, "0")}/${m.year}`),
    "Tổng đã thu",
    "Số dư",
    "Cảnh báo",
  ];
  const lines = [header.map(csvCell).join(",")];

  for (const r of matrix.rows) {
    const row = [
      r.code,
      r.displayKey,
      ...matrix.months.map((m) => r.cells.get(m.key) ?? 0),
      r.daThu,
      r.soDu,
      r.hetHocPhi ? "HET HOC PHI" : "",
    ];
    lines.push(row.map(csvCell).join(","));
  }

  // BOM để Excel nhận UTF-8 (tiếng Việt).
  const csv = "﻿" + lines.join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ma-tran-thu-hoc-phi.csv"`,
    },
  });
}
