import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
export async function GET(req: NextRequest) {
  const auth = await requireApiSession(req);
  if (auth.response) return auth.response;
  const district = req.nextUrl.searchParams.get("district");
  const fiscalYear = req.nextUrl.searchParams.get("fiscalYear");
  const [government, market] = await Promise.all([
    prisma.governmentRate.findMany({ where: { verified: true, ...(district ? { district } : {}), ...(fiscalYear ? { fiscalYear } : {}) }, orderBy: [{ itemCode: "asc" }, { effectiveDate: "desc" }] }),
    prisma.marketRate.findMany({ where: { verified: true, OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }] }, orderBy: [{ itemCode: "asc" }, { quoteDate: "desc" }] }),
  ]);
  return NextResponse.json({ government, market });
}
export async function POST(req: NextRequest) {
  const auth = await requireApiSession(req, ["OWNER"]);
  if (auth.response) return auth.response;
  const body = await req.json().catch(() => null);
  if (!body || !["GOVERNMENT", "MARKET"].includes(body.kind)) return NextResponse.json({ error: "kind must be GOVERNMENT or MARKET" }, { status: 400 });
  const required = ["itemCode", "specification", "unit", "rateNPR"];
  if (required.some((key) => body[key] === undefined || body[key] === "")) return NextResponse.json({ error: "Item code, specification, unit and rate are required" }, { status: 400 });
  const rate = Number(body.rateNPR);
  if (!Number.isFinite(rate) || rate < 0) return NextResponse.json({ error: "Rate must be a non-negative number" }, { status: 400 });
  if (body.kind === "GOVERNMENT") {
    if (!body.district || !body.fiscalYear || !body.sourceDocument || !body.effectiveDate || Number.isNaN(Date.parse(body.effectiveDate))) return NextResponse.json({ error: "District, fiscal year, source document and valid effective date are required" }, { status: 400 });
    const record = await prisma.governmentRate.create({ data: { itemCode: String(body.itemCode), specification: String(body.specification), unit: String(body.unit), rateNPR: rate, district: String(body.district), fiscalYear: String(body.fiscalYear), sourceDocument: String(body.sourceDocument), sourceReference: body.sourceReference ? String(body.sourceReference) : null, effectiveDate: new Date(body.effectiveDate), verified: true, verifiedBy: auth.session!.username, verifiedAt: new Date() } });
    return NextResponse.json(record, { status: 201 });
  }
  if (!body.supplierName || !body.supplierLocation || !body.quoteDate || Number.isNaN(Date.parse(body.quoteDate))) return NextResponse.json({ error: "Supplier, supplier location and valid quote date are required" }, { status: 400 });
  const record = await prisma.marketRate.create({ data: { itemCode: String(body.itemCode), specification: String(body.specification), unit: String(body.unit), rateNPR: rate, supplierName: String(body.supplierName), supplierLocation: String(body.supplierLocation), quoteDate: new Date(body.quoteDate), validUntil: body.validUntil ? new Date(body.validUntil) : null, vatIncluded: Boolean(body.vatIncluded), transportIncluded: Boolean(body.transportIncluded), sourceReference: body.sourceReference ? String(body.sourceReference) : null, verified: true, verifiedBy: auth.session!.username, verifiedAt: new Date() } });
  return NextResponse.json(record, { status: 201 });
}
