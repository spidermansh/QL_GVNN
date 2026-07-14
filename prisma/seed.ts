// Seed dữ liệu Kim Academy từ data/raw/*.json vào SQLite.
// Chạy bằng: npx prisma db seed  (cấu hình "prisma.seed" = "tsx prisma/seed.ts").
// Idempotent: xóa sạch bảng trước khi nạp lại.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();
const RAW = join(process.cwd(), "data", "raw");

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(RAW, name), "utf-8")) as T;
}

// ---- Kiểu dữ liệu thô ----
interface RawTeacher {
  stt: number;
  name: string;
  rate2024: number;
  rate2025: number;
  rate2026: number;
  active: number | null;
}
interface RawStudent {
  nameVi: string | null;
  nameEn: string | null;
  displayKey: string;
  grade: string | null;
  code: string;
  status: number | string | null;
  xl_daThu?: number;
  xl_tienDaHoc?: number;
  xl_conLai?: number;
}
interface RawPayment {
  studentKey: string;
  code: string;
  month: string;
  amount: number;
}
interface RawSession {
  no: number;
  week: number | null;
  dow: string | null;
  date: string | null;
  month: number | null;
  teacher: string | null;
  s1: string | null;
  s2: string | null;
  s3: string | null;
  grade: string | null;
  start: string | null;
  end: string | null;
  durationMin: number | null;
  hourStudent: number | string | null;
  hourTeacher: number | string | null;
  state: string | null;
  noteKhue: string | null;
  noteKim: string | null;
  noteTien: string | null;
  paid: number | null;
  score1: string | number | null;
  score2: string | number | null;
  thang: number | null;
  nam: number | null;
}

// ---- Helpers parse ----
function toNumber(v: number | string | null | undefined): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const cleaned = v.replace(",", ".").trim(); // "0,5" -> "0.5"
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function studentActive(status: number | string | null): boolean {
  if (status === null || status === undefined) return false;
  const s = String(status).trim();
  return s === "1";
}

// Buổi bị hủy -> attended = false. Còn lại mặc định true (khớp cách Excel cộng giờ).
function isCancelled(state: string | null): boolean {
  if (!state) return false;
  const s = state.toLowerCase();
  return s.includes("cancel") || s.includes("hủy") || s.includes("huy");
}

function splitDisplayKey(key: string): { vi: string | null; en: string | null } {
  const parts = key.split(" - ");
  if (parts.length >= 2) {
    return { vi: parts[0].trim(), en: parts.slice(1).join(" - ").trim() };
  }
  return { vi: key.trim(), en: null };
}

async function main() {
  console.log("=== Seed Kim Academy ===");

  // 1. Xóa sạch (thứ tự tôn trọng khóa ngoại)
  await prisma.sessionStudent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();
  await prisma.class.deleteMany();
  await prisma.teacherRate.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.user.deleteMany();

  // 2. Teachers + rates
  const rawTeachers = readJson<RawTeacher[]>("teachers.json");
  const teacherByName = new Map<string, number>();
  for (const t of rawTeachers) {
    const teacher = await prisma.teacher.create({
      data: {
        name: t.name,
        active: t.active === null ? true : t.active === 1,
      },
    });
    teacherByName.set(t.name, teacher.id);
    const rates: { year: number; ratePerHour: number }[] = [];
    if (t.rate2024 > 0) rates.push({ year: 2024, ratePerHour: t.rate2024 });
    if (t.rate2025 > 0) rates.push({ year: 2025, ratePerHour: t.rate2025 });
    if (t.rate2026 > 0) rates.push({ year: 2026, ratePerHour: t.rate2026 });
    if (rates.length) {
      await prisma.teacherRate.createMany({
        data: rates.map((r) => ({ teacherId: teacher.id, ...r })),
      });
    }
  }
  console.log(`Teachers: ${teacherByName.size}`);

  // 3. Classes (distinct grade) + Students
  const rawStudents = readJson<RawStudent[]>("students.json");
  const gradeSet = new Set<string>();
  for (const s of rawStudents) if (s.grade) gradeSet.add(s.grade.trim());
  const classByName = new Map<string, number>();
  for (const g of gradeSet) {
    const c = await prisma.class.create({ data: { name: g } });
    classByName.set(g, c.id);
  }

  const studentByCode = new Map<string, number>();
  const studentByDisplayKey = new Map<string, number>(); // fallback
  let missingCodeCounter = 0;
  for (const s of rawStudents) {
    const classId = s.grade ? classByName.get(s.grade.trim()) ?? null : null;
    // Một số HV thiếu mã trong Excel -> tự sinh mã "NOCODE###"
    let code = s.code && String(s.code).trim();
    if (!code) {
      missingCodeCounter++;
      code = "NOCODE" + String(missingCodeCounter).padStart(3, "0");
    }
    const st = await prisma.student.create({
      data: {
        code,
        nameVi: s.nameVi,
        nameEn: s.nameEn,
        displayKey: s.displayKey,
        grade: s.grade,
        classId,
        status: studentActive(s.status) ? "ACTIVE" : "STOPPED",
      },
    });
    studentByCode.set(code, st.id);
    if (!studentByDisplayKey.has(s.displayKey)) {
      studentByDisplayKey.set(s.displayKey, st.id);
    }
  }
  console.log(`Classes: ${classByName.size}, Students: ${studentByCode.size}`);

  // 4. Payments (gắn theo code, fallback displayKey)
  const rawPayments = readJson<RawPayment[]>("payments.json");
  let payOk = 0;
  let payOrphan = 0;
  const paymentData: {
    studentId: number;
    date: Date;
    month: number;
    year: number;
    amount: number;
  }[] = [];
  for (const p of rawPayments) {
    let sid = studentByCode.get(p.code);
    if (!sid) sid = studentByDisplayKey.get(p.studentKey);
    if (!sid) {
      payOrphan++;
      continue;
    }
    const d = parseDate(p.month) ?? new Date();
    paymentData.push({
      studentId: sid,
      date: d,
      month: d.getMonth() + 1,
      year: d.getFullYear(),
      amount: Math.round(toNumber(p.amount)),
    });
    payOk++;
  }
  await prisma.payment.createMany({ data: paymentData });
  console.log(`Payments: ${payOk} nạp, ${payOrphan} không gắn được HV`);

  // 5. Sessions + SessionStudents
  const rawSessions = readJson<RawSession[]>("sessions.json");
  let autoCounter = 0;

  // đảm bảo có teacher cho buổi thiếu GV
  async function ensureTeacher(name: string | null): Promise<number> {
    const key = (name && name.trim()) || "KHÔNG RÕ GV";
    let id = teacherByName.get(key);
    if (!id) {
      const t = await prisma.teacher.create({
        data: { name: key, active: false, note: "Tự sinh khi import buổi học" },
      });
      id = t.id;
      teacherByName.set(key, id);
    }
    return id;
  }

  // tạo HV tối thiểu nếu buổi học có HV chưa tồn tại
  async function ensureStudent(displayKey: string): Promise<number> {
    const id = studentByDisplayKey.get(displayKey);
    if (id) return id;
    autoCounter++;
    const code = "AUTO" + String(autoCounter).padStart(3, "0");
    const { vi, en } = splitDisplayKey(displayKey);
    const st = await prisma.student.create({
      data: {
        code,
        nameVi: vi,
        nameEn: en,
        displayKey,
        status: "ACTIVE",
      },
    });
    studentByCode.set(code, st.id);
    studentByDisplayKey.set(displayKey, st.id);
    return st.id;
  }

  let sessCount = 0;
  let skippedTesting = 0;
  let skippedNoStudent = 0;
  let ssCount = 0;

  for (const r of rawSessions) {
    const rawStuds = [r.s1, r.s2, r.s3];
    // bỏ dòng có bất kỳ HV chứa "TESTING"
    if (rawStuds.some((x) => x && x.toUpperCase().includes("TESTING"))) {
      skippedTesting++;
      continue;
    }
    const studs = rawStuds
      .map((x) => (x ? x.trim() : null))
      .filter((x): x is string => !!x);
    if (studs.length === 0) {
      skippedNoStudent++;
      continue;
    }

    const teacherId = await ensureTeacher(r.teacher);
    const date = parseDate(r.date) ?? new Date();
    const month = r.thang ?? date.getMonth() + 1;
    const year = r.nam ?? date.getFullYear();
    const attended = !isCancelled(r.state);

    const session = await prisma.session.create({
      data: {
        date,
        week: r.week ?? null,
        dayOfWeek: r.dow ?? null,
        month,
        year,
        teacherId,
        grade: r.grade !== null && r.grade !== undefined ? String(r.grade) : null,
        startTime: r.start ?? null,
        endTime: r.end ?? null,
        durationMin: r.durationMin ?? null,
        hourForStudent: toNumber(r.hourStudent),
        hourForTeacher: toNumber(r.hourTeacher),
        state: r.state ?? null,
        paid: r.paid === 1,
        noteInternal:
          [r.noteKhue, r.noteKim, r.noteTien]
            .filter(Boolean)
            .join(" | ") || null,
      },
    });
    sessCount++;

    const scores = [r.score1, r.score2, null]; // score1->s1, score2->s2
    const seen = new Set<number>();
    for (let i = 0; i < studs.length; i++) {
      const sid = await ensureStudent(studs[i]);
      if (seen.has(sid)) continue; // tránh trùng HV trong 1 buổi
      seen.add(sid);
      const sc = scores[i];
      await prisma.sessionStudent.create({
        data: {
          sessionId: session.id,
          studentId: sid,
          attended,
          score: sc !== null && sc !== undefined ? String(sc) : null,
        },
      });
      ssCount++;
    }
  }
  console.log(
    `Sessions: ${sessCount} nạp (${skippedTesting} TESTING, ${skippedNoStudent} không HV bỏ qua), SessionStudent: ${ssCount}, HV tự sinh: ${autoCounter}`,
  );

  // 6. Users (3 role)
  const hash = (pw: string) => bcrypt.hashSync(pw, 10);
  await prisma.user.createMany({
    data: [
      {
        name: "Quản trị viên",
        email: "admin@kim.local",
        passwordHash: hash("admin123"),
        role: "ADMIN",
      },
      {
        name: "Kế toán",
        email: "ketoan@kim.local",
        passwordHash: hash("admin123"),
        role: "ACCOUNTANT",
      },
      {
        name: "Giáo vụ",
        email: "giaovu@kim.local",
        passwordHash: hash("admin123"),
        role: "ACADEMIC",
      },
    ],
  });
  console.log("Users: 3 (admin / kế toán / giáo vụ) — mật khẩu: admin123");

  console.log("=== Seed xong ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
