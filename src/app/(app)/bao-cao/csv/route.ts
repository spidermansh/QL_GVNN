import { getCurrentUser } from "@/lib/auth";
import { can, PERMISSIONS } from "@/lib/rbac";
import { getMonthlyReports, type MonthReport } from "@/lib/queries";
import { buildCsv, csvResponse } from "@/lib/csv";
import { formatMonth } from "@/lib/format";

export const dynamic = "force-dynamic";

function parseMonthKey(v: string | null): { y: number; m: number } | null {
  if (!v) return null;
  const [y, m] = v.split("-").map(Number);
  if (!y || !m) return null;
  return { y, m };
}

function inRange(
  r: MonthReport,
  from: { y: number; m: number } | null,
  to: { y: number; m: number } | null,
): boolean {
  const v = r.year * 12 + r.month;
  if (from && v < from.y * 12 + from.m) return false;
  if (to && v > to.y * 12 + to.m) return false;
  return true;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Chưa đăng nhập", { status: 401 });
  if (!can(user.role, PERMISSIONS.financeView)) {
    return new Response("Không có quyền", { status: 403 });
  }

  const url = new URL(req.url);
  const from = parseMonthKey(url.searchParams.get("tuThang"));
  const to = parseMonthKey(url.searchParams.get("denThang"));

  const all = await getMonthlyReports();
  const reports = all.filter((r) => inRange(r, from, to));

  const rows = reports.map((r) => [
    formatMonth(r.month, r.year),
    r.daThu,
    r.doanhThuGhiNhan,
    r.chiLuong,
    r.loiNhuan,
    r.tySuat.toFixed(1) + "%",
  ]);

  const csv = buildCsv(
    [
      "Thang",
      "Da thu",
      "Doanh thu ghi nhan",
      "Chi luong",
      "Loi nhuan",
      "Ti suat LN",
    ],
    rows,
  );
  return csvResponse(csv, "bao-cao-thu-chi.csv");
}
