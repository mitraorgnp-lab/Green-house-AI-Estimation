import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, DEVICE_COOKIE, SESSION_COOKIE, verifyPassword, newDeviceId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const deviceName = typeof body.deviceName === "string" ? body.deviceName.trim().slice(0, 100) : "Web Browser";
    if (!username || !password) return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    const account = await prisma.userAccount.findUnique({ where: { username } });
    if (!account || !account.active || !verifyPassword(password, account.passwordHash)) return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });

    let deviceId = req.cookies.get(DEVICE_COOKIE)?.value;
    let device = deviceId ? await prisma.authorizedDevice.findUnique({ where: { deviceId } }) : null;
    if (!device || device.userId !== account.id || device.revokedAt) {
      deviceId = newDeviceId();
      const reusable = await prisma.authorizedDevice.findFirst({ where: { revokedAt: { not: null } }, orderBy: { slot: "asc" } });
      try {
        if (reusable) {
          device = await prisma.authorizedDevice.update({ where: { deviceId: reusable.deviceId }, data: { deviceId, userId: account.id, deviceName, lastSeenAt: new Date(), revokedAt: null } });
        } else {
          const occupied = await prisma.authorizedDevice.findMany({ select: { slot: true } });
          const slot = [1, 2].find((candidate) => !occupied.some((item) => item.slot === candidate));
          if (!slot) return NextResponse.json({ error: "The two-device limit has been reached. Ask the Owner to revoke an unused device." }, { status: 403 });
          device = await prisma.authorizedDevice.create({ data: { deviceId, userId: account.id, deviceName, slot } });
        }
      } catch {
        return NextResponse.json({ error: "Device enrollment limit reached. Ask the Owner to revoke an unused device." }, { status: 403 });
      }
    } else {
      await prisma.authorizedDevice.update({ where: { deviceId }, data: { deviceName, lastSeenAt: new Date() } });
    }
    if (!deviceId) throw new Error("Device enrollment did not return a device identifier.");
    const token = createSessionToken({ sub: account.id, username: account.username, role: account.role as "OWNER" | "ENGINEER", deviceId, exp: Math.floor(Date.now() / 1000) + 43200 });
    const response = NextResponse.json({ success: true, account: { username: account.username, role: account.role } });
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 43200 });
    response.cookies.set(DEVICE_COOKIE, deviceId, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 31536000 });
    return response;
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ error: "Unable to sign in. Check server configuration." }, { status: 500 });
  }
}
