// Đối chiếu số liệu sau seed với kỳ vọng từ Excel.
// Chạy: npm run reconcile  (tsx scripts/reconcile.ts)

import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  tongDaThu,
  gioDaHoc,
  tienDaHoc,
  soDu,
  soBuoiConLai,
  luongGVThang,
  gioDayGV,
} from "../src/lib/finance";
import { getPayrollMonthlyTotals } from "../src/lib/queries";
import { formatVND } from "../src/lib/format";

const prisma = new PrismaClient();

function line(label: string, got: number, expected: number, unit = "") {
  const diff = got - expected;
  const ok = Math.abs(diff) < 1; // sai số < 1 đơn vị
  const flag = ok ? "OK   " : "LỆCH ";
  console.log(
    `  [${flag}] ${label}: tính = ${fmt(got, unit)} | kỳ vọng = ${fmt(
      expected,
      unit,
    )}${ok ? "" : ` | lệch = ${fmt(diff, unit)}`}`,
  );
  return ok;
}

function fmt(n: number, unit: string): string {
  if (unit === "đ") return formatVND(n);
  if (unit === "h") return `${n.toFixed(2)}h`;
  return String(n);
}

async function main() {
  console.log("=== ĐỐI CHIẾU SAU SEED ===\n");
  let allOk = true;

  // --- HV MINH ĐỨC - TIM ---
  console.log("1) Học viên MINH ĐỨC - TIM");
  const md = await prisma.student.findFirst({
    where: { displayKey: "MINH ĐỨC - TIM" },
    include: {
      payments: true,
      sessionStudents: {
        include: { session: { select: { hourForStudent: true } } },
      },
    },
  });
  if (!md) {
    console.log("  KHÔNG tìm thấy HV MINH ĐỨC - TIM!");
    allOk = false;
  } else {
    const daThu = tongDaThu(md.payments);
    const ssData = md.sessionStudents.map((ss) => ({
      attended: ss.attended,
      hourForStudent: ss.session.hourForStudent,
    }));
    const gio = gioDaHoc(ssData);
    const tienHoc = tienDaHoc(gio);
    const du = soDu(daThu, tienHoc);
    const buoiConLai = soBuoiConLai(du);

    allOk = line("Đã thu", daThu, 12_260_000, "đ") && allOk;
    allOk = line("Giờ đã học", gio, 51.8, "h") && allOk;
    allOk = line("Tiền đã học", tienHoc, 10_360_000, "đ") && allOk;
    allOk = line("Số dư", du, 1_900_000, "đ") && allOk;
    allOk = line("Số buổi còn lại", buoiConLai, 19) && allOk;
  }

  // --- GV BELLA tháng 1/2026 ---
  console.log("\n2) Giáo viên BELLA — tháng 1/2026");
  const bella = await prisma.teacher.findFirst({ where: { name: "BELLA" } });
  if (!bella) {
    console.log("  KHÔNG tìm thấy GV BELLA!");
    allOk = false;
  } else {
    const sessions = await prisma.session.findMany({
      where: { teacherId: bella.id, month: 1, year: 2026 },
      select: { hourForTeacher: true },
    });
    const rate = await prisma.teacherRate.findFirst({
      where: { teacherId: bella.id, year: 2026 },
    });
    const rph = rate?.ratePerHour ?? 0;
    const gio = gioDayGV(sessions);
    const luong = luongGVThang(sessions, rph);
    console.log(`  Đơn giá/giờ năm 2026: ${formatVND(rph)}`);
    allOk = line("Giờ dạy tháng 1/2026", gio, 18.5, "h") && allOk;
    allOk = line("Lương tháng 1/2026", luong, 2_497_500, "đ") && allOk;
  }

  // --- Chi lương theo tháng vs thu_chi_totals.json ---
  console.log(
    "\n3) Chi lương GV theo tháng (tính runtime) vs thu_chi_totals.json",
  );
  console.log(
    "   (Lệch nhỏ là bình thường: Excel có làm tròn/điều chỉnh thủ công; chỉ log để tham chiếu)",
  );
  const totals = JSON.parse(
    readFileSync(join(process.cwd(), "data", "raw", "thu_chi_totals.json"), "utf-8"),
  ) as { period: string; thu: number; chi: number; loiNhuan: number }[];
  const payroll = await getPayrollMonthlyTotals();
  const payrollByKey = new Map<string, number>();
  for (const p of payroll) payrollByKey.set(`${p.year}-${p.month}`, p.tongLuong);

  let chiMatch = 0;
  let chiClose = 0;
  let chiOff = 0;
  for (const t of totals) {
    // Chỉ nhận dòng có period dạng ISO date (bỏ dòng "TỔNG ...").
    if (!/^\d{4}-\d{2}-\d{2}/.test(t.period)) continue;
    const d = new Date(t.period);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const got = payrollByKey.get(key) ?? 0;
    const diff = got - t.chi;
    const absDiff = Math.abs(diff);
    // Ngưỡng "khớp gần": lệch < 5% hoặc < 500k
    const closeThreshold = Math.max(t.chi * 0.05, 500_000);
    let tag: string;
    if (absDiff < 1) {
      tag = "KHỚP ";
      chiMatch++;
    } else if (absDiff <= closeThreshold) {
      tag = "~GẦN ";
      chiClose++;
    } else {
      tag = "LỆCH ";
      chiOff++;
    }
    console.log(
      `  [${tag}] ${key}: chi tính = ${formatVND(got)} | Excel = ${formatVND(
        t.chi,
      )}${absDiff >= 1 ? ` | lệch = ${formatVND(diff)}` : ""}`,
    );
  }
  console.log(
    `   -> ${chiMatch} khớp, ${chiClose} gần khớp, ${chiOff} lệch đáng kể.`,
  );

  console.log(
    `\n=== KẾT QUẢ: ${allOk ? "TẤT CẢ MỤC BẮT BUỘC KHỚP" : "CÓ MỤC LỆCH (xem trên)"} ===`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
