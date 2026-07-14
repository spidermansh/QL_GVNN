// Truy vấn tổng hợp (import Prisma). Mọi phép tính tiền/giờ vẫn gọi lib/finance.ts.
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import {
  tongDaThu,
  gioDaHoc,
  tienDaHoc,
  soDu,
  soBuoiConLai,
  hetHocPhi,
  gioDayGV,
  luongGVThang,
  loiNhuan,
  tySuatLoiNhuan,
  mucCanhBaoSoDu,
  canhBaoNghi,
  type MucCanhBao,
} from "./finance";
import { weekNumber } from "./datetime";

export interface StudentFinance {
  daThu: number;
  gioDaHoc: number;
  tienDaHoc: number;
  soDu: number;
  soBuoiConLai: number;
  hetHocPhi: boolean;
}

/** Tính tài chính cho 1 HV từ payments + sessionStudents (attended). */
export async function getStudentFinance(
  studentId: number,
): Promise<StudentFinance> {
  const [payments, ss] = await Promise.all([
    prisma.payment.findMany({
      where: { studentId },
      select: { amount: true },
    }),
    prisma.sessionStudent.findMany({
      where: { studentId },
      select: {
        attended: true,
        session: { select: { hourForStudent: true } },
      },
    }),
  ]);
  const daThu = tongDaThu(payments);
  const gio = gioDaHoc(
    ss.map((r) => ({
      attended: r.attended,
      hourForStudent: r.session.hourForStudent,
    })),
  );
  const tien = tienDaHoc(gio);
  const du = soDu(daThu, tien);
  return {
    daThu,
    gioDaHoc: gio,
    tienDaHoc: tien,
    soDu: du,
    soBuoiConLai: soBuoiConLai(du),
    hetHocPhi: hetHocPhi(du),
  };
}

/**
 * Tính tài chính cho NHIỀU HV cùng lúc (tránh N+1).
 * Trả Map<studentId, StudentFinance>.
 */
export async function getStudentFinanceBulk(
  studentIds: number[],
): Promise<Map<number, StudentFinance>> {
  const result = new Map<number, StudentFinance>();
  if (studentIds.length === 0) return result;

  const [payments, ss] = await Promise.all([
    prisma.payment.groupBy({
      by: ["studentId"],
      where: { studentId: { in: studentIds } },
      _sum: { amount: true },
    }),
    prisma.sessionStudent.findMany({
      where: { studentId: { in: studentIds }, attended: true },
      select: {
        studentId: true,
        session: { select: { hourForStudent: true } },
      },
    }),
  ]);

  const daThuByStudent = new Map<number, number>();
  for (const p of payments) {
    daThuByStudent.set(p.studentId, p._sum.amount ?? 0);
  }
  const gioByStudent = new Map<number, number>();
  for (const r of ss) {
    gioByStudent.set(
      r.studentId,
      (gioByStudent.get(r.studentId) ?? 0) + r.session.hourForStudent,
    );
  }

  for (const id of studentIds) {
    const daThu = daThuByStudent.get(id) ?? 0;
    const gio = gioByStudent.get(id) ?? 0;
    const tien = tienDaHoc(gio);
    const du = soDu(daThu, tien);
    result.set(id, {
      daThu,
      gioDaHoc: gio,
      tienDaHoc: tien,
      soDu: du,
      soBuoiConLai: soBuoiConLai(du),
      hetHocPhi: hetHocPhi(du),
    });
  }
  return result;
}

/** Sinh mã HV mới dạng HV### tăng dần, tránh trùng. */
export async function nextStudentCode(): Promise<string> {
  const rows = await prisma.student.findMany({
    where: { code: { startsWith: "HV" } },
    select: { code: true },
  });
  let max = 0;
  for (const r of rows) {
    const m = /^HV(\d+)$/.exec(r.code);
    if (m) {
      const n = Number(m[1]);
      if (n > max) max = n;
    }
  }
  return "HV" + String(max + 1).padStart(3, "0");
}

export interface PaymentMatrix {
  months: { month: number; year: number; key: string }[]; // cột (sắp theo thời gian)
  rows: {
    studentId: number;
    code: string;
    displayKey: string;
    cells: Map<string, number>; // key "year-month" -> tổng thu tháng đó
    daThu: number;
    soDu: number;
    hetHocPhi: boolean;
  }[];
}

/**
 * Ma trận thu theo tháng: hàng = HV, cột = các tháng có phát sinh thu.
 * Số dư & cảnh báo tính qua finance.ts.
 */
export async function getPaymentMatrix(): Promise<PaymentMatrix> {
  const [payments, students] = await Promise.all([
    prisma.payment.findMany({
      select: { studentId: true, month: true, year: true, amount: true },
    }),
    prisma.student.findMany({
      select: { id: true, code: true, displayKey: true },
      orderBy: { code: "asc" },
    }),
  ]);

  // Tập cột tháng (cells = breakdown theo tháng, chỉ để hiển thị ma trận)
  const monthKeys = new Set<string>();
  const cellByStudent = new Map<number, Map<string, number>>();
  for (const p of payments) {
    const key = `${p.year}-${p.month}`;
    monthKeys.add(key);
    if (!cellByStudent.has(p.studentId)) {
      cellByStudent.set(p.studentId, new Map());
    }
    const cells = cellByStudent.get(p.studentId)!;
    cells.set(key, (cells.get(key) ?? 0) + p.amount);
  }

  const months = [...monthKeys]
    .map((k) => {
      const [y, m] = k.split("-").map(Number);
      return { year: y, month: m, key: k };
    })
    .sort((a, b) => a.year - b.year || a.month - b.month)
    .map((x) => ({ month: x.month, year: x.year, key: x.key }));

  // A8: daThu + số dư đều lấy từ MỘT nguồn duy nhất (getStudentFinanceBulk),
  // tránh lệch giữa ma trận và trang HV.
  const financeMap = await getStudentFinanceBulk(students.map((s) => s.id));

  const rows = students
    .filter((s) => cellByStudent.has(s.id)) // chỉ HV có phát sinh thu
    .map((s) => {
      const f = financeMap.get(s.id);
      return {
        studentId: s.id,
        code: s.code,
        displayKey: s.displayKey,
        cells: cellByStudent.get(s.id) ?? new Map<string, number>(),
        daThu: f?.daThu ?? 0,
        soDu: f?.soDu ?? 0,
        hetHocPhi: f?.hetHocPhi ?? false,
      };
    });

  return { months, rows };
}

export interface TeacherStat {
  teacherId: number;
  gioDay: number;
  luongDaTra: number; // tổng lương theo từng năm × đơn giá năm đó
}

/**
 * Thống kê giờ dạy + lương (runtime) cho nhiều GV.
 * Lương tính theo từng (năm) × đơn giá năm đó; năm thiếu đơn giá coi = 0.
 */
export async function getTeacherStatsBulk(
  teacherIds: number[],
): Promise<Map<number, TeacherStat>> {
  const result = new Map<number, TeacherStat>();
  if (teacherIds.length === 0) return result;

  const [grouped, rates] = await Promise.all([
    prisma.session.groupBy({
      by: ["teacherId", "year"],
      where: { teacherId: { in: teacherIds } },
      _sum: { hourForTeacher: true },
    }),
    prisma.teacherRate.findMany({
      where: { teacherId: { in: teacherIds } },
      select: { teacherId: true, year: true, ratePerHour: true },
    }),
  ]);

  const rateMap = new Map<string, number>();
  for (const r of rates) {
    rateMap.set(`${r.teacherId}:${r.year}`, r.ratePerHour);
  }

  for (const id of teacherIds) {
    result.set(id, { teacherId: id, gioDay: 0, luongDaTra: 0 });
  }
  for (const g of grouped) {
    const stat = result.get(g.teacherId)!;
    const gio = g._sum.hourForTeacher ?? 0;
    stat.gioDay += gio;
    const rate = rateMap.get(`${g.teacherId}:${g.year}`) ?? 0;
    stat.luongDaTra += Math.round(gio * rate);
  }
  return result;
}

export interface TeacherMonthStat {
  month: number;
  year: number;
  gioDay: number;
  ratePerHour: number;
  luong: number;
}

/** Bảng giờ dạy & lương theo tháng cho 1 GV. */
export async function getTeacherMonthlyStats(
  teacherId: number,
): Promise<TeacherMonthStat[]> {
  const [grouped, rates] = await Promise.all([
    prisma.session.groupBy({
      by: ["month", "year"],
      where: { teacherId },
      _sum: { hourForTeacher: true },
    }),
    prisma.teacherRate.findMany({
      where: { teacherId },
      select: { year: true, ratePerHour: true },
    }),
  ]);
  const rateByYear = new Map<number, number>();
  for (const r of rates) rateByYear.set(r.year, r.ratePerHour);

  const stats = grouped.map((g) => {
    const gio = gioDayGV([{ hourForTeacher: g._sum.hourForTeacher ?? 0 }]);
    const rate = rateByYear.get(g.year) ?? 0;
    return {
      month: g.month,
      year: g.year,
      gioDay: gio,
      ratePerHour: rate,
      luong: luongGVThang(
        [{ hourForTeacher: gio }],
        rate,
      ),
    };
  });
  stats.sort((a, b) => a.year - b.year || a.month - b.month);
  return stats;
}

// ---- Bảng lương theo tháng (toàn trung tâm) ----

export interface PayrollRow {
  teacherId: number;
  teacherName: string;
  gioDay: number;
  ratePerHour: number;
  luong: number;
  thieuDonGia: boolean; // A4: có giờ dạy nhưng chưa cấu hình đơn giá năm -> lương 0 giả
}

export interface Payroll {
  month: number;
  year: number;
  rows: PayrollRow[];
  tongGio: number;
  tongLuong: number;
  soGvThieuDonGia: number; // A4: số GV thiếu đơn giá (để UI cảnh báo)
}

/**
 * Bảng lương của tất cả GV có dạy trong 1 tháng.
 * Đơn giá lấy theo năm của tháng đó; năm thiếu đơn giá -> cờ thieuDonGia (A4).
 */
export async function getPayroll(
  month: number,
  year: number,
): Promise<Payroll> {
  const [grouped, teachers, rates] = await Promise.all([
    prisma.session.groupBy({
      by: ["teacherId"],
      where: { month, year },
      _sum: { hourForTeacher: true },
    }),
    prisma.teacher.findMany({ select: { id: true, name: true } }),
    prisma.teacherRate.findMany({
      where: { year },
      select: { teacherId: true, ratePerHour: true },
    }),
  ]);

  const nameById = new Map(teachers.map((t) => [t.id, t.name]));
  const rateById = new Map(rates.map((r) => [r.teacherId, r.ratePerHour]));

  const rows: PayrollRow[] = grouped.map((g) => {
    const gio = gioDayGV([{ hourForTeacher: g._sum.hourForTeacher ?? 0 }]);
    const hasRate = rateById.has(g.teacherId);
    const rate = rateById.get(g.teacherId) ?? 0;
    return {
      teacherId: g.teacherId,
      teacherName: nameById.get(g.teacherId) ?? `GV#${g.teacherId}`,
      gioDay: gio,
      ratePerHour: rate,
      luong: luongGVThang([{ hourForTeacher: gio }], rate),
      thieuDonGia: gio > 0 && (!hasRate || rate <= 0),
    };
  });
  rows.sort((a, b) => b.luong - a.luong || a.teacherName.localeCompare(b.teacherName));

  const tongGio = rows.reduce((s, r) => s + r.gioDay, 0);
  const tongLuong = rows.reduce((s, r) => s + r.luong, 0);
  const soGvThieuDonGia = rows.filter((r) => r.thieuDonGia).length;
  return { month, year, rows, tongGio, tongLuong, soGvThieuDonGia };
}

/**
 * Tổng hợp giờ dạy + lương toàn trung tâm theo từng tháng (sheet "5.TH LƯƠNG GVNN").
 * Tính runtime bằng groupBy(teacherId, month, year) × đơn giá năm.
 */
export interface PayrollMonthTotal {
  month: number;
  year: number;
  tongGio: number;
  tongLuong: number;
}

export async function getPayrollMonthlyTotals(): Promise<PayrollMonthTotal[]> {
  const [grouped, rates] = await Promise.all([
    prisma.session.groupBy({
      by: ["teacherId", "month", "year"],
      _sum: { hourForTeacher: true },
    }),
    prisma.teacherRate.findMany({
      select: { teacherId: true, year: true, ratePerHour: true },
    }),
  ]);
  const rateMap = new Map<string, number>();
  for (const r of rates) rateMap.set(`${r.teacherId}:${r.year}`, r.ratePerHour);

  const byMonth = new Map<string, PayrollMonthTotal>();
  for (const g of grouped) {
    const key = `${g.year}-${g.month}`;
    if (!byMonth.has(key)) {
      byMonth.set(key, { month: g.month, year: g.year, tongGio: 0, tongLuong: 0 });
    }
    const row = byMonth.get(key)!;
    const gio = g._sum.hourForTeacher ?? 0;
    const rate = rateMap.get(`${g.teacherId}:${g.year}`) ?? 0;
    row.tongGio += gio;
    row.tongLuong += Math.round(gio * rate);
  }
  return [...byMonth.values()].sort(
    (a, b) => a.year - b.year || a.month - b.month,
  );
}

// ---- Báo cáo tổng hợp thu-chi-lợi nhuận theo tháng ----

export interface MonthReport {
  month: number;
  year: number;
  key: string;
  daThu: number; // tiền thực thu trong tháng (Payment)
  gioHoc: number; // giờ học trong tháng
  doanhThuGhiNhan: number; // tiền đã học (accrual)
  chiLuong: number; // tổng lương GV
  loiNhuan: number;
  tySuat: number; // %
  // A1: buổi HV vắng nhưng GV vẫn được trả (đúng nghiệp vụ) — nêu để kế toán thấy khoản lệch.
  soBuoiVangTraGV: number; // số buổi không HV nào có mặt nhưng vẫn trả GV
  gioGVVang: number; // tổng giờ GV được trả cho các buổi đó
}

/**
 * Báo cáo thu-chi-LN theo từng tháng (toàn trung tâm), tính runtime.
 * - daThu: Σ Payment.amount theo (month,year)
 * - doanhThuGhiNhan: Σ giờ học attended trong tháng × 200k
 * - chiLuong: Σ giờ dạy × đơn giá năm
 */
export async function getMonthlyReports(): Promise<MonthReport[]> {
  const [payAgg, payroll, attendedRows, absentSessions] = await Promise.all([
    prisma.payment.groupBy({
      by: ["month", "year"],
      _sum: { amount: true },
    }),
    getPayrollMonthlyTotals(),
    // Tối ưu: gộp giờ học attended theo tháng NGAY TRONG DB bằng raw SQL
    // (Prisma groupBy không cộng được field qua quan hệ). ${true} được Prisma
    // bind đúng kiểu theo driver -> tương thích cả SQLite lẫn Postgres.
    // Trả ~1 dòng/tháng thay vì kéo hàng nghìn SessionStudent vào JS.
    prisma.$queryRaw<{ year: number; month: number; gio: number | null }[]>`
      SELECT s."year" AS year, s."month" AS month, SUM(s."hourForStudent") AS gio
      FROM "SessionStudent" ss
      JOIN "Session" s ON ss."sessionId" = s."id"
      WHERE ss."attended" = ${true}
      GROUP BY s."year", s."month"
    `,
    // A1: buổi có GV dạy (hourForTeacher>0) nhưng KHÔNG HV nào attended.
    prisma.session.findMany({
      where: {
        hourForTeacher: { gt: 0 },
        students: { none: { attended: true } },
      },
      select: { month: true, year: true, hourForTeacher: true },
    }),
  ]);

  const gioByMonth = new Map<string, number>();
  for (const r of attendedRows) {
    gioByMonth.set(`${r.year}-${r.month}`, Number(r.gio ?? 0));
  }

  // A1: gom buổi vắng-nhưng-trả-GV theo tháng.
  const vangByMonth = new Map<string, { count: number; gio: number }>();
  for (const s of absentSessions) {
    const key = `${s.year}-${s.month}`;
    const cur = vangByMonth.get(key) ?? { count: 0, gio: 0 };
    cur.count += 1;
    cur.gio += s.hourForTeacher;
    vangByMonth.set(key, cur);
  }

  const daThuByMonth = new Map<string, number>();
  for (const p of payAgg) {
    daThuByMonth.set(`${p.year}-${p.month}`, p._sum.amount ?? 0);
  }
  const chiByMonth = new Map<string, number>();
  for (const pr of payroll) {
    chiByMonth.set(`${pr.year}-${pr.month}`, pr.tongLuong);
  }

  // Hợp nhất mọi tháng xuất hiện ở bất kỳ nguồn nào.
  const keys = new Set<string>([
    ...daThuByMonth.keys(),
    ...gioByMonth.keys(),
    ...chiByMonth.keys(),
    ...vangByMonth.keys(),
  ]);
  const reports: MonthReport[] = [...keys].map((key) => {
    const [year, month] = key.split("-").map(Number);
    const daThu = daThuByMonth.get(key) ?? 0;
    const gioHoc = gioByMonth.get(key) ?? 0;
    const doanhThuGhiNhan = tienDaHoc(gioHoc);
    const chiLuong = chiByMonth.get(key) ?? 0;
    const vang = vangByMonth.get(key) ?? { count: 0, gio: 0 };
    return {
      month,
      year,
      key,
      daThu,
      gioHoc,
      doanhThuGhiNhan,
      chiLuong,
      loiNhuan: loiNhuan(doanhThuGhiNhan, chiLuong),
      tySuat: tySuatLoiNhuan(doanhThuGhiNhan, chiLuong),
      soBuoiVangTraGV: vang.count,
      gioGVVang: vang.gio,
    };
  });
  reports.sort((a, b) => a.year - b.year || a.month - b.month);
  return reports;
}

// ---- Top GV theo giờ dạy (trong khoảng tháng nếu truyền) ----
export interface TopTeacher {
  teacherId: number;
  teacherName: string;
  gioDay: number;
}

export async function getTopTeachersByHours(
  limit = 10,
): Promise<TopTeacher[]> {
  const [grouped, teachers] = await Promise.all([
    prisma.session.groupBy({
      by: ["teacherId"],
      _sum: { hourForTeacher: true },
    }),
    prisma.teacher.findMany({ select: { id: true, name: true } }),
  ]);
  const nameById = new Map(teachers.map((t) => [t.id, t.name]));
  return grouped
    .map((g) => ({
      teacherId: g.teacherId,
      teacherName: nameById.get(g.teacherId) ?? `GV#${g.teacherId}`,
      gioDay: g._sum.hourForTeacher ?? 0,
    }))
    .sort((a, b) => b.gioDay - a.gioDay)
    .slice(0, limit);
}

// ---- Cảnh báo học phí ----
export interface StudentAlert {
  studentId: number;
  code: string;
  displayKey: string;
  soDu: number;
  muc: MucCanhBao;
}

/** Danh sách HV đang học có cảnh báo học phí (đỏ / vàng). */
export async function getFeeAlerts(): Promise<StudentAlert[]> {
  const students = await prisma.student.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, code: true, displayKey: true },
  });
  const finance = await getStudentFinanceBulk(students.map((s) => s.id));
  const alerts: StudentAlert[] = [];
  for (const s of students) {
    const du = finance.get(s.id)?.soDu ?? 0;
    const muc = mucCanhBaoSoDu(du);
    if (muc !== "none") {
      alerts.push({
        studentId: s.id,
        code: s.code,
        displayKey: s.displayKey,
        soDu: du,
        muc,
      });
    }
  }
  // đỏ trước, rồi theo số dư tăng dần
  alerts.sort(
    (a, b) => (a.muc === b.muc ? a.soDu - b.soDu : a.muc === "do" ? -1 : 1),
  );
  return alerts;
}

// ---- Cảnh báo nghỉ 3 tuần liên tiếp ----
export interface AbsenceAlert {
  studentId: number;
  code: string;
  displayKey: string;
  wN: number;
  wN1: number;
  wN2: number;
  muc: MucCanhBao;
}

/** Tuần hiện tại (theo hôm nay) — mặc định cho tab cảnh báo nghỉ. */
export function currentWeek(): number {
  return weekNumber(new Date());
}

/**
 * Cảnh báo nghỉ cho tuần đang xét N: tính giờ học attended của mỗi HV đang học
 * ở tuần N, N-1, N-2 (một truy vấn groupBy theo week + studentId).
 */
export async function getAbsenceAlerts(weekN: number): Promise<AbsenceAlert[]> {
  const weeks = [weekN, weekN - 1, weekN - 2].filter((w) => w >= 1);

  const [students, grouped] = await Promise.all([
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, code: true, displayKey: true },
    }),
    // Tối ưu: gộp giờ theo (studentId, week) NGAY TRONG DB (raw SQL) — chỉ trả
    // ~ (số HV × 3 tuần) dòng đã cộng, thay vì kéo mọi SessionStudent vào JS.
    // Tương thích SQLite + Postgres (identifier double-quote, ${} bind theo driver).
    weeks.length
      ? prisma.$queryRaw<
          { studentId: number; week: number; gio: number | null }[]
        >`
          SELECT ss."studentId" AS "studentId", s."week" AS week,
                 SUM(s."hourForStudent") AS gio
          FROM "SessionStudent" ss
          JOIN "Session" s ON ss."sessionId" = s."id"
          WHERE ss."attended" = ${true}
            AND s."week" IN (${Prisma.join(weeks)})
          GROUP BY ss."studentId", s."week"
        `
      : Promise.resolve(
          [] as { studentId: number; week: number; gio: number | null }[],
        ),
  ]);

  // giờ theo (studentId, week)
  const gioMap = new Map<string, number>();
  for (const r of grouped) {
    gioMap.set(`${r.studentId}:${r.week}`, Number(r.gio ?? 0));
  }

  const alerts: AbsenceAlert[] = [];
  for (const s of students) {
    const wN = gioMap.get(`${s.id}:${weekN}`) ?? 0;
    const wN1 = gioMap.get(`${s.id}:${weekN - 1}`) ?? 0;
    const wN2 = gioMap.get(`${s.id}:${weekN - 2}`) ?? 0;
    const muc = canhBaoNghi({ wN, wN1, wN2 });
    if (muc !== "none") {
      alerts.push({
        studentId: s.id,
        code: s.code,
        displayKey: s.displayKey,
        wN,
        wN1,
        wN2,
        muc,
      });
    }
  }
  alerts.sort((a, b) => (a.muc === b.muc ? 0 : a.muc === "do" ? -1 : 1));
  return alerts;
}

/** Đếm nhanh tổng số cảnh báo (badge topbar/sidebar). */
export async function getAlertCounts(): Promise<{
  fee: number;
  absence: number;
  total: number;
}> {
  const [fee, absence] = await Promise.all([
    getFeeAlerts(),
    getAbsenceAlerts(currentWeek()),
  ]);
  const feeCount = fee.length;
  const absenceCount = absence.filter((a) => a.muc === "do").length;
  return {
    fee: feeCount,
    absence: absenceCount,
    total: feeCount + absenceCount,
  };
}

// ---- Lịch học tuần (TKB) ----
export interface ScheduleSession {
  id: number;
  dow: number; // 0=CN..6=T7 (theo getDay)
  startTime: string | null;
  endTime: string | null;
  teacherId: number;
  teacherName: string;
  grade: string | null;
  students: string[];
  conflictTeacher: boolean;
  conflictStudent: boolean;
}

export interface WeekSchedule {
  week: number;
  sessions: ScheduleSession[];
  total: number;
}

/** Lấy toàn bộ buổi trong 1 tuần (WEEK number), kèm phát hiện trùng lịch. */
export async function getWeekSchedule(week: number): Promise<WeekSchedule> {
  const rows = await prisma.session.findMany({
    where: { week },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      teacherId: true,
      grade: true,
      teacher: { select: { name: true } },
      students: { select: { student: { select: { id: true, displayKey: true } } } },
    },
  });

  // Phát hiện trùng: cùng GV cùng khung giờ (dow+start) > 1 buổi; cùng HV trùng khung giờ.
  const teacherSlot = new Map<string, number>();
  const studentSlot = new Map<string, number>();
  for (const r of rows) {
    const dow = r.date.getDay();
    const slot = `${dow}:${r.startTime ?? ""}`;
    teacherSlot.set(
      `${r.teacherId}:${slot}`,
      (teacherSlot.get(`${r.teacherId}:${slot}`) ?? 0) + 1,
    );
    for (const ss of r.students) {
      studentSlot.set(
        `${ss.student.id}:${slot}`,
        (studentSlot.get(`${ss.student.id}:${slot}`) ?? 0) + 1,
      );
    }
  }

  const sessions: ScheduleSession[] = rows.map((r) => {
    const dow = r.date.getDay();
    const slot = `${dow}:${r.startTime ?? ""}`;
    const conflictTeacher = (teacherSlot.get(`${r.teacherId}:${slot}`) ?? 0) > 1;
    const conflictStudent = r.students.some(
      (ss) => (studentSlot.get(`${ss.student.id}:${slot}`) ?? 0) > 1,
    );
    return {
      id: r.id,
      dow,
      startTime: r.startTime,
      endTime: r.endTime,
      teacherId: r.teacherId,
      teacherName: r.teacher.name,
      grade: r.grade,
      students: r.students.map((ss) => ss.student.displayKey),
      conflictTeacher,
      conflictStudent,
    };
  });

  return { week, sessions, total: sessions.length };
}

/** Khoảng WEEK number có dữ liệu (min/max) để giới hạn điều hướng. */
export async function getWeekBounds(): Promise<{ min: number; max: number }> {
  const [minRow, maxRow] = await Promise.all([
    prisma.session.aggregate({ _min: { week: true } }),
    prisma.session.aggregate({ _max: { week: true } }),
  ]);
  return {
    min: minRow._min.week ?? 1,
    max: maxRow._max.week ?? 1,
  };
}
