import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getPayroll } from "@/lib/queries";
import { buildCsv, csvResponse } from "@/lib/csv";
import { formatMonth } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Chưa đăng nhập", { status: 401 });
  if (!can(user.role, PERMISSIONS.financeView)) {
    return new Response("Không có quyền", { status: 403 });
  }

  const url = new URL(req.url);
  const now = new Date();
  const month = Number(url.searchParams.get("month")) || now.getMonth() + 1;
  const year = Number(url.searchParams.get("year")) || now.getFullYear();

  const payroll = await getPayroll(month, year);

  const rows = payroll.rows.map((r) => [
    r.teacherName,
    r.gioDay,
    r.ratePerHour,
    r.luong,
  ]);
  rows.push(["TONG CONG", payroll.tongGio, "", payroll.tongLuong]);

  const csv = buildCsv(
    ["Giao vien", "Gio day", "Don gia/gio", "Luong"],
    rows,
  );
  return csvResponse(
    csv,
    `luong-gv-${formatMonth(month, year).replace("/", "-")}.csv`,
  );
}
