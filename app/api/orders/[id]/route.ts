import { requireApiUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { calculateGreenhouseEstimate } from "@/lib/calculator";
import { getMasterCatalog, orderRecordToCalculationInput } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import type { OverridesMap } from "@/lib/types";
import { greenhouseOrderSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const { id } = await context.params;
    const order = await prisma.greenhouseOrder.findUnique({
      where: { id },
      include: {
        visuals: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const { id } = await context.params;
    const existing = await prisma.greenhouseOrder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await req.json();

    // Lightweight patch mode: status / selectedVisualId / overrides / vatEnabled / discount
    if (body._patchMode === "quick") {
      const updates: Record<string, unknown> = {};
      if (body.status === "Approved") {
        return NextResponse.json({ error: "Final approval requires the Engineer review workflow." }, { status: 409 });
      }
      if (body.status && ["Draft", "Quoted"].includes(body.status)) {
        updates.status = body.status;
      }
      if ("selectedVisualId" in body) {
        updates.selectedVisualId = body.selectedVisualId || null;
        await prisma.orderVisual.updateMany({
          where: { orderId: id },
          data: { isSelected: false },
        });
        if (body.selectedVisualId) {
          await prisma.orderVisual.updateMany({
            where: { id: body.selectedVisualId, orderId: id },
            data: { isSelected: true },
          });
        }
      }
      if ("notes" in body) {
        updates.notes = body.notes ?? null;
      }

      if (body.overrides !== undefined || body.vatEnabled !== undefined) {
        const catalog = await getMasterCatalog();
        const nextOverrides: OverridesMap =
          body.overrides !== undefined
            ? body.overrides
            : JSON.parse(existing.overridesJson || "{}");

        const calcInput = orderRecordToCalculationInput(
          {
            ...existing,
            vatEnabled:
              body.vatEnabled !== undefined ? Boolean(body.vatEnabled) : existing.vatEnabled,
          },
          nextOverrides
        );
        const calcResult = calculateGreenhouseEstimate(calcInput, catalog);

        updates.vatEnabled = calcInput.vatEnabled;
        updates.overridesJson = JSON.stringify(nextOverrides);
        updates.structureBoqJson = JSON.stringify(calcResult.structureBoq);
        updates.coveringBoqJson = JSON.stringify(calcResult.coveringBoq);
        updates.dripBoqJson = JSON.stringify(calcResult.dripBoq);
        updates.summaryJson = JSON.stringify(calcResult.summary);
        updates.subTotalNPR = calcResult.summary.subTotalNPR;
        updates.taxableAmountNPR = calcResult.summary.taxableAmountNPR;
        updates.vatAmountNPR = calcResult.summary.vatAmountNPR;
        updates.grandTotalNPR = calcResult.summary.grandTotalNPR;
        updates.costPerSqmNPR = calcResult.summary.costPerSqmNPR;
      }

      const updated = await prisma.greenhouseOrder.update({
        where: { id },
        data: updates,
        include: { visuals: { orderBy: { createdAt: "desc" } } },
      });

      return NextResponse.json(updated);
    }

    // Full order edit mode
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

    const updated = await prisma.greenhouseOrder.update({
      where: { id },
      data: {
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
      include: { visuals: { orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/orders/[id] error:", error);
    const message = error instanceof Error ? error.message : "Failed to update order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await requireApiUser();
  if (!authUser) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const { id } = await context.params;
    await prisma.greenhouseOrder.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete order" }, { status: 400 });
  }
}
