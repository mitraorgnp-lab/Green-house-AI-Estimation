import { requireApiUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { calculateGreenhouseEstimate } from "@/lib/calculator";
import { generateNextQuoteNumber, getMasterCatalog } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import { greenhouseOrderSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (status && status !== "All") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { clientName: { contains: search } },
        { clientPanNo: { contains: search } },
        { quoteNumber: { contains: search } },
        { clientDistrict: { contains: search } },
      ];
    }

    const orders = await prisma.greenhouseOrder.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { visuals: true } },
      },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = greenhouseOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.status === "Approved") {
      return NextResponse.json({ error: "Final approval requires the Engineer review workflow." }, { status: 409 });
    }
    const catalog = await getMasterCatalog();
    const quoteNumber = await generateNextQuoteNumber();

    const calcResult = calculateGreenhouseEstimate(
      {
        fieldType: data.fieldType,
        lengthM: data.lengthM,
        widthM: data.widthM,
        gutterHeightM: data.gutterHeightM,
        ridgeHeightM: data.ridgeHeightM,
        roofShape: data.roofShape,
        columnSpacingM: data.columnSpacingM,
        maxSpanWidthM: data.maxSpanWidthM,
        pipeMaterialType: data.pipeMaterialType,
        columnPipeId: data.columnPipeId,
        trussPipeId: data.trussPipeId,
        purlinPipeId: data.purlinPipeId,
        bracingPipeId: data.bracingPipeId,
        doorPipeId: data.doorPipeId ?? null,
        polymerId: data.polymerId,
        meshId: data.meshId,
        sidewallVentHeightM: data.sidewallVentHeightM,
        apronHeightM: data.apronHeightM,
        includeDrip: data.includeDrip,
        bedSpacingM: data.bedSpacingM,
        dripLinesPerBed: data.dripLinesPerBed,
        dripLateralId: data.dripLateralId ?? null,
        mainlineDistanceM: data.mainlineDistanceM,
        includeFertigation: data.includeFertigation,
        includeWaterTank: data.includeWaterTank,
        transportEnabled: data.transportEnabled,
        transportMode: data.transportMode,
        transportValue: data.transportValue,
        insuranceEnabled: data.insuranceEnabled,
        insuranceMode: data.insuranceMode,
        insuranceValue: data.insuranceValue,
        laborMode: data.laborMode,
        laborRateNPR: data.laborRateNPR,
        discountMode: data.discountMode,
        discountValue: data.discountValue,
        vatEnabled: data.vatEnabled,
        vatRatePercent: data.vatRatePercent,
        overrides: data.overrides,
      },
      catalog
    );

    const created = await prisma.greenhouseOrder.create({
      data: {
        quoteNumber,
        status: data.status,
        clientName: data.clientName,
        clientPanNo: data.clientPanNo || null,
        clientPhone: data.clientPhone,
        clientAddress: data.clientAddress,
        clientDistrict: data.clientDistrict,
        orderDate: new Date(data.orderDate),
        validityDays: data.validityDays,
        fieldType: data.fieldType,
        lengthM: data.lengthM,
        widthM: data.widthM,
        areaSqm: calcResult.geometry.areaSqm,
        gutterHeightM: data.gutterHeightM,
        ridgeHeightM: data.ridgeHeightM,
        roofShape: data.roofShape,
        columnSpacingM: data.columnSpacingM,
        maxSpanWidthM: data.maxSpanWidthM,
        pipeMaterialType: data.pipeMaterialType,
        columnPipeId: data.columnPipeId,
        trussPipeId: data.trussPipeId,
        purlinPipeId: data.purlinPipeId,
        bracingPipeId: data.bracingPipeId,
        doorPipeId: data.doorPipeId ?? null,
        polymerId: data.polymerId,
        meshId: data.meshId,
        sidewallVentHeightM: data.sidewallVentHeightM,
        apronHeightM: data.apronHeightM,
        includeDrip: data.includeDrip,
        bedSpacingM: data.bedSpacingM,
        dripLinesPerBed: data.dripLinesPerBed,
        dripLateralId: data.dripLateralId ?? null,
        mainlineDistanceM: data.mainlineDistanceM,
        includeFertigation: data.includeFertigation,
        includeWaterTank: data.includeWaterTank,
        transportEnabled: data.transportEnabled,
        transportMode: data.transportMode,
        transportValue: data.transportValue,
        insuranceEnabled: data.insuranceEnabled,
        insuranceMode: data.insuranceMode,
        insuranceValue: data.insuranceValue,
        laborMode: data.laborMode,
        laborRateNPR: data.laborRateNPR,
        discountMode: data.discountMode,
        discountValue: data.discountValue,
        vatEnabled: data.vatEnabled,
        vatRatePercent: data.vatRatePercent,
        structureBoqJson: JSON.stringify(calcResult.structureBoq),
        coveringBoqJson: JSON.stringify(calcResult.coveringBoq),
        dripBoqJson: JSON.stringify(calcResult.dripBoq),
        summaryJson: JSON.stringify(calcResult.summary),
        overridesJson: JSON.stringify(data.overrides ?? {}),
        notes: data.notes ?? null,
        subTotalNPR: calcResult.summary.subTotalNPR,
        taxableAmountNPR: calcResult.summary.taxableAmountNPR,
        vatAmountNPR: calcResult.summary.vatAmountNPR,
        grandTotalNPR: calcResult.summary.grandTotalNPR,
        costPerSqmNPR: calcResult.summary.costPerSqmNPR,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    const message = error instanceof Error ? error.message : "Failed to create order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
