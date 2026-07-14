// Session tối giản: cookie ký HMAC-SHA256 bằng Web Crypto (chạy được cả Node lẫn Edge/middleware).
// Không phụ thuộc next-auth để tránh lỗi version trên Next 16.

const COOKIE_NAME = "kim_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 ngày

export interface SessionData {
  userId: number;
  email: string;
  name: string;
  role: string; // ADMIN | ACCOUNTANT | ACADEMIC
  exp: number; // epoch giây
}

function getSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET chưa được cấu hình");
  return s;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmac(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Ký session -> chuỗi cookie "payloadB64.sig". */
export async function signSession(
  data: Omit<SessionData, "exp">,
): Promise<string> {
  const full: SessionData = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SEC,
  };
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(full)));
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

/** Xác thực + giải mã cookie. Trả null nếu sai chữ ký hoặc hết hạn. */
export async function verifySession(
  token: string | undefined | null,
): Promise<SessionData | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmac(payload);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const json = new TextDecoder().decode(fromBase64Url(payload));
    const data = JSON.parse(json) as SessionData;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = COOKIE_NAME;
export const SESSION_MAX_AGE = MAX_AGE_SEC;
