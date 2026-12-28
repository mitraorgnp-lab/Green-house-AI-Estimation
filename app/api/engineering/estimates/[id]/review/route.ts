import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(req, ["ENGINEER"]);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const decision = body.decision;
  if (!["APPROVED", "REVISION_REQUIRED", "REJECTED"].includes(decision) || !Array.isArray(body.checklist)) return NextResponse.json({ error: "A valid decision and review checklist are required" }, { status: 400 });
  const snapshot = await prisma.engineeringEstimateSnapshot.findUnique({ where: { id } });
  if (!snapshot) return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  if (snapshot.status !== "UNDER_REVIEW") return NextResponse.json({ error: "Only submitted estimates can be reviewed" }, { status: 409 });
  const revisionReference = createHash("sha256").update(snapshot.inputsJson + snapshot.calculationJson + snapshot.boqJson + snapshot.pricingSnapshotJson + snapshot.costSummaryJson).digest("hex");
  const status = decision === "APPROVED" ? "APPROVED" : "REVISION_REQUIRED";
  const updated = await prisma.$transaction(async (tx) => {
    await tx.engineeringReview.create({ data: { projectId: snapshot.projectId, revision: snapshot.revision, reviewerAccount: auth.session!.username, decision, checklistJson: JSON.stringify(body.checklist), comments: typeof body.comments === "string" ? body.comments : null, revisionReference } });
    return tx.engineeringEstimateSnapshot.update({ where: { id }, data: { status, approvedBy: decision === "APPROVED" ? auth.session!.username : null, approvedAt: decision === "APPROVED" ? new Date() : null } });
  });
  return NextResponse.json({ snapshot: updated, revisionReference });
}
