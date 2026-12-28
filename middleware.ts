import { NextRequest, NextResponse } from "next/server";

const COOKIE = "aagami_session";
function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}
async function validSession(token: string | undefined) {
  const secret = process.env.AAGAMI_AUTH_SECRET;
  if (!secret || secret.length < 32 || !token) return false;
  const [body, signature] = token.split(".");
  if (!body || !signature) return false;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const verified = await crypto.subtle.verify("HMAC", key, decodeBase64Url(signature), new TextEncoder().encode(body));
    if (!verified) return false;
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(body))) as { exp?: number; role?: string };
    return typeof payload.exp === "number" && payload.exp > Math.floor(Date.now() / 1000) && ["OWNER", "ENGINEER"].includes(payload.role ?? "");
  } catch { return false; }
}
export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path === "/login" || path.startsWith("/api/auth/") || path.startsWith("/_next/") || path === "/favicon.ico" || path === "/robots.txt") {
    return NextResponse.next();
  }
  const valid = await validSession(req.cookies.get(COOKIE)?.value);
  if (valid) return NextResponse.next();
  if (path.startsWith("/api/")) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", path);
  return NextResponse.redirect(url);
}
export const config = { matcher: ["/((?!.*\\.).*)", "/api/:path*"] };
