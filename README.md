# Kim Academy — Hệ thống quản lý trung tâm GVNN

Ứng dụng web quản lý toàn diện trung tâm ngoại ngữ Kim Academy (khóa học online với giáo viên nước ngoài): quản lý học viên, giáo viên, buổi học & điểm danh, thu học phí, tính học phí/số dư, lịch học tuần, lương giáo viên tháng, báo cáo tổng hợp và cảnh báo.

## Công nghệ

- **Next.js 15/16** (App Router) + **TypeScript** + **Tailwind CSS v4**
- **Prisma** + **SQLite** (dev) — tương thích PostgreSQL (prod): chỉ đổi `provider` + `DATABASE_URL`
- Xác thực cookie HMAC tự viết + phân quyền theo vai trò (RBAC): **Admin / Kế toán / Giáo vụ**
- Kiểm thử: **Vitest**

## Các module

Dashboard · Học viên · Giáo viên · Buổi học & Điểm danh · Điểm danh hàng loạt · Thu học phí (+ hoàn tiền/điều chỉnh + phiếu thu) · Lịch học tuần · TKB mẫu (tự sinh buổi) · Lương GV (+ phiếu lương + chốt lương) · Báo cáo · Cảnh báo · Nhật ký audit.

## Quy ước nghiệp vụ

- 1 buổi học = 30 phút = 0.5 giờ = **100.000đ/học viên**.
- Học viên định danh bằng "TÊN VIỆT - TÊN ANH" + mã HV.
- Lương GV tháng = Σ(giờ dạy trong tháng) × đơn giá/giờ theo năm.
- Doanh thu ghi nhận (accrual) = tiền đã học; chênh lệch với tiền đã thu = công nợ/thu trước.
- Mọi số tổng được tính **runtime** từ dữ liệu gốc (không lưu số cứng).

## Cài đặt & chạy

```bash
npm install

# Tạo file môi trường từ mẫu rồi điền giá trị
cp .env.example .env
#   DATABASE_URL="file:./dev.db"
#   AUTH_SECRET="<chuỗi ngẫu nhiên dài>"   (sinh bằng: openssl rand -base64 32)

# Tạo schema DB + nạp dữ liệu mẫu từ data/raw/
npm run db:push
npm run db:seed

# Chạy dev
npm run dev
```

Mở http://localhost:3000

### Tài khoản demo (sau khi seed)

| Email | Mật khẩu | Vai trò |
|---|---|---|
| admin@kim.local | admin123 | Quản trị (ADMIN) |
| ketoan@kim.local | admin123 | Kế toán (ACCOUNTANT) |
| giaovu@kim.local | admin123 | Giáo vụ (ACADEMIC) |

> Đổi mật khẩu mặc định trước khi dùng thật.

## Lệnh hữu ích

```bash
npm run build       # Build production
npm run lint        # ESLint
npm test            # Chạy unit test (Vitest)
npm run reconcile   # Đối chiếu số liệu tính toán với dữ liệu gốc
```

## Nâng cấp lên PostgreSQL

1. `prisma/schema.prisma`: đổi `datasource db { provider = "postgresql" }`.
2. `.env`: đổi `DATABASE_URL` sang chuỗi Postgres.
3. `npx prisma migrate dev` rồi `npm run db:seed`.

Schema đã tránh tính năng SQLite-only nên tương thích trực tiếp.

## Cấu trúc chính

```
prisma/          schema.prisma, seed.ts
scripts/         reconcile.ts (đối chiếu số liệu)
data/raw/        dữ liệu nguồn (JSON) để seed
src/lib/         finance.ts (công thức thuần), queries.ts, datetime.ts,
                 schedule-gen.ts, audit.ts, rbac.ts, auth.ts...
src/components/ui/  thư viện component dùng chung
src/app/(app)/   các trang module (bảo vệ bởi auth)
```
