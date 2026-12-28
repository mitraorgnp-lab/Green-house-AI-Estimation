import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const expected = process.env.AAGAMI_BOOTSTRAP_TOKEN;
  if (!expected || expected.length < 24) return NextResponse.json({ error: "Bootstrap is disabled: configure a strong AAGAMI_BOOTSTRAP_TOKEN temporarily." }, { status: 503 });
  const supplied = req.headers.get("x-aagami-bootstrap-token");
  if (supplied !== expected) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const count = await prisma.userAccount.count();
  if (count !== 0) return NextResponse.json({ error: "Accounts are already initialized. Bootstrap cannot be repeated." }, { status: 409 });
  const ownerUsername = process.env.AAGAMI_OWNER_USERNAME?.trim().toLowerCase();
  const ownerPassword = process.env.AAGAMI_OWNER_PASSWORD;
  const engineerUsername = process.env.AAGAMI_ENGINEER_USERNAME?.trim().toLowerCase();
  const engineerPassword = process.env.AAGAMI_ENGINEER_PASSWORD;
  if (!ownerUsername || !ownerPassword || !engineerUsername || !engineerPassword ||
      ownerPassword.length < 12 || engineerPassword.length < 12 || ownerUsername === engineerUsername) {
    return NextResponse.json({ error: "Set distinct Owner and Engineer usernames and passwords (minimum 12 characters)." }, { status: 400 });
  }
  await prisma.$transaction([
    prisma.userAccount.create({ data: { username: ownerUsername, role: "OWNER", passwordHash: hashPassword(ownerPassword) } }),
    prisma.userAccount.create({ data: { username: engineerUsername, role: "ENGINEER", passwordHash: hashPassword(engineerPassword) } }),
  ]);
  return NextResponse.json({ success: true, message: "Owner and Engineer accounts initialized. Remove bootstrap environment variables now." }, { status: 201 });
}
