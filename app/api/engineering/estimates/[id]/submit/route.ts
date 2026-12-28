import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(req);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const snapshot = await prisma.engineeringEstimateSnapshot.findUnique({ where: { id } });
  if (!snapshot) return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  if (!["CALCULATED", "REVISION_REQUIRED"].includes(snapshot.status)) return NextResponse.json({ error: "Only a calculated or returned revision can be submitted" }, { status: 409 });
  const updated = await prisma.engineeringEstimateSnapshot.update({ where: { id }, data: { status: "UNDER_REVIEW" } });
  return NextResponse.json(updated);
}
