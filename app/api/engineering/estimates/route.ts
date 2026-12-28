import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { priceEstimate, type EstimateRequest } from "@/lib/engineering-estimation";
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(req);
  if (auth.response) return auth.response;
  try {
    const body = await req.json();
    const profile = await prisma.engineeringDesignProfile.findUnique({ where: { profileCode_version: { profileCode: String(body.profileCode), version: String(body.profileVersion) } } });
    if (!profile || profile.status !== "PUBLISHED") return NextResponse.json({ error: "A published, Engineer-reviewed design profile is required." }, { status: 422 });
    const lines = Array.isArray(body.quantityLines) ? body.quantityLines : [];
    if (!lines.length) return NextResponse.json({ error: "At least one BOQ quantity line is required." }, { status: 400 });
    const codes: string[] = [...new Set<string>(lines.map((line: Record<string, unknown>) => String(line.itemCode ?? "")))];
    const [government, market] = await Promise.all([
      prisma.governmentRate.findMany({ where: { itemCode: { in: codes }, district: String(body.district), fiscalYear: String(body.fiscalYear), verified: true } }),
      prisma.marketRate.findMany({ where: { itemCode: { in: codes }, verified: true, OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }] }, orderBy: { quoteDate: "desc" } }),
    ]);
    const request: EstimateRequest = { ...body, projectId: String(body.projectId), revision: Number(body.revision ?? 1), profileId: profile.id, profileVersion: profile.version, governmentRates: government.map((r) => ({ ...r, effectiveDate: r.effectiveDate.toISOString() })), marketRates: market.map((r) => ({ ...r, quoteDate: r.quoteDate.toISOString(), validUntil: r.validUntil?.toISOString() })), quantityLines: lines };
    const result = priceEstimate(request);
    const snapshot = await prisma.engineeringEstimateSnapshot.create({ data: { projectId: result.projectId, revision: result.revision, status: "CALCULATED", district: result.district, fiscalYear: result.fiscalYear, rateMode: result.rateMode, profileId: profile.id, profileVersion: profile.version, language: result.language, documentType: result.documentType, inputsJson: JSON.stringify(body.inputs ?? {}), calculationJson: JSON.stringify({ calculatedAt: result.calculatedAt, warnings: result.warnings }), boqJson: JSON.stringify(result.lines), pricingSnapshotJson: JSON.stringify({ governmentRates: request.governmentRates, marketRates: request.marketRates, charges: result.charges }), costSummaryJson: JSON.stringify({ materialSubtotalNPR: result.materialSubtotalNPR, chargeSubtotalNPR: result.chargeSubtotalNPR, taxableBaseNPR: result.taxableBaseNPR, vatRatePercent: result.vatRatePercent, vatAmountNPR: result.vatAmountNPR, grandTotalNPR: result.grandTotalNPR }), createdBy: auth.session!.username } });
    return NextResponse.json({ snapshot, estimate: result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate estimate";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
