import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { computeStructuralGeometry } from "@/lib/calculator";
import { orderRecordToCalculationInput } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import type { EstimateSummary, StandardBoqItem, StructureBoqItem } from "@/lib/types";
import { EngineeringEstimateReport } from "@/components/EngineeringEstimateReport";

export const dynamic = "force-dynamic";

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export default async function EngineeringEstimateReportPage(props: {
  params: Promise<{ id: string }>;
}) {
  await requirePageUser();
  const { id } = await props.params;
  const [order, settings] = await Promise.all([
    prisma.greenhouseOrder.findUnique({ where: { id } }),
    prisma.companySettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!order) notFound();

  const [polymer, mesh] = await Promise.all([
    prisma.polymerMaster.findUnique({ where: { id: order.polymerId } }),
    prisma.meshMaster.findUnique({ where: { id: order.meshId } }),
  ]);
  const geometry = computeStructuralGeometry(orderRecordToCalculationInput(order));
  const structureBoq = parseJson<StructureBoqItem[]>(order.structureBoqJson, []);
  const coveringBoq = parseJson<StandardBoqItem[]>(order.coveringBoqJson, []);
  const dripBoq = parseJson<StandardBoqItem[]>(order.dripBoqJson, []);
  const summary = parseJson<EstimateSummary>(order.summaryJson, {
    structureSubtotalNPR: 0, totalSteelWeightKg: 0, totalStandardPipesPcs: 0,
    coveringSubtotalNPR: 0, dripSubtotalNPR: 0, materialSubtotalNPR: 0,
    laborCostNPR: 0, laborDescription: "", transportCostNPR: 0, transportDescription: "",
    insuranceCostNPR: 0, insuranceDescription: "", logisticsSubtotalNPR: 0,
    subTotalNPR: 0, discountAmountNPR: 0, discountDescription: "",
    taxableAmountNPR: 0, vatEnabled: false, vatRatePercent: 0, vatAmountNPR: 0,
    grandTotalNPR: 0, costPerSqmNPR: 0, costPerSqftNPR: 0, amountInWords: "",
    overriddenCount: 0,
  });

  return (
    <EngineeringEstimateReport
      order={{
        id: order.id, quoteNumber: order.quoteNumber, status: order.status,
        clientName: order.clientName, clientPanNo: order.clientPanNo,
        clientPhone: order.clientPhone, clientAddress: order.clientAddress,
        clientDistrict: order.clientDistrict, orderDate: order.orderDate.toISOString(),
        validityDays: order.validityDays, fieldType: order.fieldType,
        lengthM: order.lengthM, widthM: order.widthM, areaSqm: order.areaSqm,
        gutterHeightM: order.gutterHeightM, ridgeHeightM: order.ridgeHeightM,
        roofShape: order.roofShape, columnSpacingM: order.columnSpacingM,
        pipeMaterialType: order.pipeMaterialType, polymerName: polymer?.name || "Unknown / अज्ञात",
        meshName: mesh?.name || "Unknown / अज्ञात", sidewallVentHeightM: order.sidewallVentHeightM,
        apronHeightM: order.apronHeightM, includeDrip: order.includeDrip,
        includeFertigation: order.includeFertigation, includeWaterTank: order.includeWaterTank,
        bedSpacingM: order.bedSpacingM, dripLinesPerBed: order.dripLinesPerBed,
        vatEnabled: order.vatEnabled, vatRatePercent: order.vatRatePercent, notes: order.notes,
      }}
      company={{
        name: settings?.companyName || "Aagami Agriculture Suppliers",
        address: settings?.companyAddress || "Birauta, Pokhara-17, Kaski, Nepal",
        phone: settings?.companyPhone || "",
        email: settings?.companyEmail || "",
        panVat: settings?.companyPanVat || "",
      }}
      geometry={geometry}
      structureBoq={structureBoq}
      coveringBoq={coveringBoq}
      dripBoq={dripBoq}
      summary={summary}
    />
  );
}
