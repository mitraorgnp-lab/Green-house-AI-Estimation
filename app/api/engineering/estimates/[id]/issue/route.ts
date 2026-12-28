import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { assertFinalReportCanBeIssued } from "@/lib/engineering-estimation";
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(req, ["ENGINEER"]);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const snapshot = await prisma.engineeringEstimateSnapshot.findUnique({ where: { id } });
  if (!snapshot) return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  const latest = await prisma.engineeringEstimateSnapshot.findFirst({ where: { projectId: snapshot.projectId }, orderBy: { revision: "desc" } });
  try {
    assertFinalReportCanBeIssued({ status: snapshot.status, approvedRevision: snapshot.approvedAt ? snapshot.revision : null, currentRevision: latest?.revision ?? -1 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Approval required" }, { status: 409 });
  }
  const issued = await prisma.engineeringEstimateSnapshot.update({ where: { id }, data: { status: "FINAL_ISSUED", issuedAt: new Date() } });
  return NextResponse.json({ snapshot: issued, reportData: { inputs: JSON.parse(issued.inputsJson), calculation: JSON.parse(issued.calculationJson), boq: JSON.parse(issued.boqJson), pricing: JSON.parse(issued.pricingSnapshotJson), costSummary: JSON.parse(issued.costSummaryJson), language: issued.language, documentType: issued.documentType } });
}
