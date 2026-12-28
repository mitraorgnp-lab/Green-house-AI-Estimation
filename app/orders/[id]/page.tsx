import { notFound } from "next/navigation";
import { computeStructuralGeometry } from "@/lib/calculator";
import { getMasterCatalog, orderRecordToCalculationInput } from "@/lib/master-data";
import { prisma } from "@/lib/prisma";
import type {
  EstimateSummary,
  OverridesMap,
  StandardBoqItem,
  StructureBoqItem,
} from "@/lib/types";
import { LocalOrderDetailClient } from "@/components/LocalOrderClient";
import { OrderDetailView } from "@/components/OrderDetailView";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  if (id.startsWith("local-") || id.startsWith("sample-order-")) {
    return (
      <WorkspaceShell>
        <LocalOrderDetailClient orderId={id} />
      </WorkspaceShell>
    );
  }

  try {
    const [order, catalog] = await Promise.all([
      prisma.greenhouseOrder.findUnique({
        where: { id },
        include: {
          visuals: { orderBy: { createdAt: "desc" } },
        },
      }),
      getMasterCatalog(),
    ]);

    if (!order) notFound();

    const calcInput = orderRecordToCalculationInput(order);
    const geometry = computeStructuralGeometry(calcInput);

    const structureBoq: StructureBoqItem[] = JSON.parse(order.structureBoqJson || "[]");
    const coveringBoq: StandardBoqItem[] = JSON.parse(order.coveringBoqJson || "[]");
    const dripBoq: StandardBoqItem[] = JSON.parse(order.dripBoqJson || "[]");
    const summary: EstimateSummary = JSON.parse(order.summaryJson);
    const overrides: OverridesMap = JSON.parse(order.overridesJson || "{}");

    const polymer = catalog.polymers.find((p) => p.id === order.polymerId);
    const mesh = catalog.meshes.find((m) => m.id === order.meshId);

    return (
      <WorkspaceShell>
        <OrderDetailView
          databaseConnected
          order={{
            id: order.id,
            quoteNumber: order.quoteNumber,
            status: order.status,
            clientName: order.clientName,
            clientPanNo: order.clientPanNo,
            clientPhone: order.clientPhone,
            clientAddress: order.clientAddress,
            clientDistrict: order.clientDistrict,
            orderDate: order.orderDate.toISOString(),
            validityDays: order.validityDays,
            fieldType: order.fieldType,
            lengthM: order.lengthM,
            widthM: order.widthM,
            areaSqm: order.areaSqm,
            gutterHeightM: order.gutterHeightM,
            ridgeHeightM: order.ridgeHeightM,
            roofShape: order.roofShape as "V" | "Curve",
            columnSpacingM: order.columnSpacingM,
            pipeMaterialType: order.pipeMaterialType,
            polymerName: polymer?.name ?? "UV Polymer Film",
            meshName: mesh?.name ?? "Sidewall Mesh",
            sidewallVentHeightM: order.sidewallVentHeightM,
            apronHeightM: order.apronHeightM,
            includeDrip: order.includeDrip,
            bedSpacingM: order.bedSpacingM,
            dripLinesPerBed: order.dripLinesPerBed,
            vatEnabled: order.vatEnabled,
            vatRatePercent: order.vatRatePercent,
            notes: order.notes,
            selectedVisualId: order.selectedVisualId,
          }}
          settings={catalog.settings}
          geometry={geometry}
          initialStructureBoq={structureBoq}
          initialCoveringBoq={coveringBoq}
          initialDripBoq={dripBoq}
          initialSummary={summary}
          initialOverrides={overrides}
          initialVisuals={order.visuals.map((v) => ({
            id: v.id,
            orderId: v.orderId,
            prompt: v.prompt,
            imageUrl: v.imageUrl,
            provider: v.provider,
            viewType: v.viewType,
            isSelected: v.isSelected,
            createdAt: v.createdAt.toISOString(),
          }))}
        />
      </WorkspaceShell>
    );
  } catch (error) {
    console.warn("Order detail falling back to local browser workspace:", error);
    return (
      <WorkspaceShell>
        <LocalOrderDetailClient orderId={id} />
      </WorkspaceShell>
    );
  }
}
