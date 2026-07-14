// Helper đọc session phía server (server component / route handler).
import { cookies } from "next/headers";
import { verifySession, SESSION_COOKIE, type SessionData } from "./session";

export { roleLabel } from "./role-label";

/** Lấy session hiện tại (null nếu chưa đăng nhập). */
export async function getCurrentUser(): Promise<SessionData | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySession(token);
}
