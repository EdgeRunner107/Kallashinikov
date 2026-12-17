import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const lifetime = 8 * 60 * 60;
const secure = process.env.NODE_ENV === "production";
const name = secure ? "__Host-ksh-session" : "ksh-session";
const options = {
  httpOnly: true,
  secure,
  sameSite: "strict" as const,
  path: "/",
};
const password = process.env.ADMIN_PASSWORD;
const secret = process.env.ADMIN_SESSION_SECRET;
export const configured = Boolean(password && secret && secret.length >= 32);

function mac(value: string) {
  return createHmac("sha256", secret!).update(value).digest();
}
export function correctPassword(value: unknown) {
  return (
    configured &&
    typeof value === "string" &&
    value.length <= 1024 &&
    timingSafeEqual(mac("password:" + value), mac("password:" + password))
  );
}
function signature(body: string) {
  return mac("session:v1:" + body + ":" + password);
}
export async function signIn() {
  if (!configured) throw Error("관리자 환경변수를 확인하세요.");
  const data = [
    Date.now() + lifetime * 1000,
    randomBytes(24).toString("base64url"),
  ].join(".");
  (await cookies()).set(
    name,
    data + "." + signature(data).toString("base64url"),
    { ...options, maxAge: lifetime },
  );
}
export async function signOut() {
  (await cookies()).set(name, "", { ...options, maxAge: 0 });
}
export async function hasSession() {
  if (!configured) return false;
  const value = (await cookies()).get(name)?.value;
  if (!value || !/^\d{13}\.[\w-]{32}\.[\w-]{43}$/.test(value)) return false;
  const [expires, nonce, tag] = value.split(".");
  const expected = signature(expires + "." + nonce).toString("base64url");
  return (
    Number(expires) > Date.now() &&
    timingSafeEqual(Buffer.from(tag), Buffer.from(expected))
  );
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin") || "";
  if (
    !URL.canParse(origin) ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return false;
  const u = new URL(origin);
  return (
    u.host === req.headers.get("host") &&
    (u.protocol === "https:" ||
      (u.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)))
  );
}
