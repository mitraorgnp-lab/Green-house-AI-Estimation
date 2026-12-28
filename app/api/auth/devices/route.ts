import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
export async function GET(req: NextRequest) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  const devices = await prisma.authorizedDevice.findMany({ orderBy: { lastSeenAt: "desc" }, include: { user: { select: { username: true, role: true } } } });
  return NextResponse.json(devices);
}
export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (typeof body.deviceId !== "string") return NextResponse.json({ error: "deviceId is required" }, { status: 400 });
  const device = await prisma.authorizedDevice.findUnique({ where: { deviceId: body.deviceId } });
  if (!device) return NextResponse.json({ error: "Device not found" }, { status: 404 });
  await prisma.authorizedDevice.update({ where: { deviceId: body.deviceId }, data: { revokedAt: new Date() } });
  return NextResponse.json({ success: true });
}
