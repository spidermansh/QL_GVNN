import { loginAction } from "@/app/actions/auth";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Đăng nhập — Kim Academy",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-800">Kim Academy</h1>
          <p className="mt-1 text-sm text-slate-500">
            Hệ thống quản lý trung tâm
          </p>
        </div>
        <LoginForm action={loginAction} />
        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <p className="font-medium text-slate-600">Tài khoản demo:</p>
          <p>admin@kim.local / admin123 (Quản trị)</p>
          <p>ketoan@kim.local / admin123 (Kế toán)</p>
          <p>giaovu@kim.local / admin123 (Giáo vụ)</p>
        </div>
      </div>
    </div>
  );
}
