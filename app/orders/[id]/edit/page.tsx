import { notFound } from "next/navigation";
import { getMasterCatalog } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import { LocalOrderEditClient } from "@/components/LocalOrderClient";
import { OrderWizardForm } from "@/components/OrderWizardForm";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import type { GreenhouseOrderFormValues } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function EditOrderPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  if (id.startsWith("local-") || id.startsWith("sample-order-")) {
    return (
      <WorkspaceShell>
        <LocalOrderEditClient orderId={id} />
      </WorkspaceShell>
    );
  }

  try {
    const [order, catalog] = await Promise.all([
      prisma.greenhouseOrder.findUnique({ where: { id } }),
      getMasterCatalog(),
    ]);

    if (!order) notFound();

    let overrides = {};
    try {
      overrides = JSON.parse(order.overridesJson || "{}");
    } catch {
      overrides = {};
    }

    const initialValues: Partial<GreenhouseOrderFormValues> = {
      clientName: order.clientName,
      clientPanNo: order.clientPanNo ?? "",
      clientPhone: order.clientPhone,
      clientAddress: order.clientAddress,
      clientDistrict: order.clientDistrict,
      orderDate: order.orderDate.toISOString().slice(0, 10),
      validityDays: order.validityDays,
      status: order.status as "Draft" | "Quoted" | "Approved",
      fieldType: order.fieldType as GreenhouseOrderFormValues["fieldType"],
      lengthM: order.lengthM,
      widthM: order.widthM,
      gutterHeightM: order.gutterHeightM,
      ridgeHeightM: order.ridgeHeightM,
      roofShape: order.roofShape as "V" | "Curve",
      columnSpacingM: order.columnSpacingM,
      maxSpanWidthM: order.maxSpanWidthM,
      pipeMaterialType: order.pipeMaterialType as "MS Pipe" | "GI Pipe",
      columnPipeId: order.columnPipeId,
      trussPipeId: order.trussPipeId,
      purlinPipeId: order.purlinPipeId,
      bracingPipeId: order.bracingPipeId,
      doorPipeId: order.doorPipeId,
      polymerId: order.polymerId,
      meshId: order.meshId,
      sidewallVentHeightM: order.sidewallVentHeightM,
      apronHeightM: order.apronHeightM,
      includeDrip: order.includeDrip,
      bedSpacingM: order.bedSpacingM,
      dripLinesPerBed: order.dripLinesPerBed,
      dripLateralId: order.dripLateralId,
      mainlineDistanceM: order.mainlineDistanceM,
      includeFertigation: order.includeFertigation,
      includeWaterTank: order.includeWaterTank,
      transportEnabled: order.transportEnabled,
      transportMode: order.transportMode as "FLAT" | "PER_KM" | "PERCENT",
      transportValue: order.transportValue,
      insuranceEnabled: order.insuranceEnabled,
      insuranceMode: order.insuranceMode as "PERCENT" | "FLAT",
      insuranceValue: order.insuranceValue,
      laborMode: order.laborMode as "PER_SQM" | "FLAT",
      laborRateNPR: order.laborRateNPR,
      discountMode: order.discountMode as "PERCENT" | "FLAT",
      discountValue: order.discountValue,
      vatEnabled: order.vatEnabled,
      vatRatePercent: order.vatRatePercent,
      notes: order.notes ?? "",
      overrides,
    };

    return (
      <WorkspaceShell>
        <OrderWizardForm
          catalog={catalog}
          mode="edit"
          orderId={order.id}
          initialValues={initialValues}
          databaseConnected
        />
      </WorkspaceShell>
    );
  } catch (error) {
    console.warn("Order edit falling back to local browser workspace:", error);
    return (
      <WorkspaceShell>
        <LocalOrderEditClient orderId={id} />
      </WorkspaceShell>
    );
  }
}
