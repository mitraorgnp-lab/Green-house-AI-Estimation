import { createHmac, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "aagami_session";
export const DEVICE_COOKIE = "aagami_device";
export type AccountRole = "OWNER" | "ENGINEER";
type SessionPayload = { sub: string; username: string; role: AccountRole; deviceId: string; exp: number };

function secret() {
  const value = process.env.AAGAMI_AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AAGAMI_AUTH_SECRET must be configured with at least 32 characters.");
  return value;
}
const b64 = (value: string) => Buffer.from(value).toString("base64url");
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }
export function createSessionToken(payload: SessionPayload) {
  const body = b64(JSON.stringify(payload));
  return body + "." + sign(body);
}
export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.sub || !payload.deviceId || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (payload.role !== "OWNER" && payload.role !== "ENGINEER") return null;
    return payload;
  } catch { return null; }
}
export function hashPassword(password: string, salt = randomUUID()) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function newDeviceId() { return randomUUID(); }
export function getRequestSession(req: NextRequest) {
  return verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
}
export async function requireApiSession(req: NextRequest, roles?: AccountRole[]) {
  const session = getRequestSession(req);
  if (!session) return { session: null, response: Response.json({ error: "Authentication required" }, { status: 401 }) };
  const [account, device] = await Promise.all([
    prisma.userAccount.findUnique({ where: { id: session.sub } }),
    prisma.authorizedDevice.findUnique({ where: { deviceId: session.deviceId } }),
  ]);
  if (!account || !account.active || !device || device.revokedAt || device.userId !== account.id) {
    return { session: null, response: Response.json({ error: "Session or device is no longer authorized" }, { status: 401 }) };
  }
  if (roles && !roles.includes(account.role as AccountRole)) {
    return { session: null, response: Response.json({ error: "Insufficient permission" }, { status: 403 }) };
  }
  await prisma.authorizedDevice.update({ where: { deviceId: device.deviceId }, data: { lastSeenAt: new Date() } });
  return { session: { ...session, role: account.role as AccountRole }, response: null };
}
