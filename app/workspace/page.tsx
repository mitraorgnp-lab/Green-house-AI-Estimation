import { prisma } from "@/lib/prisma";
import { OrdersDashboard } from "@/components/OrdersDashboard";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function WorkspacePage() {
  try {
    const orders = await prisma.greenhouseOrder.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { visuals: true } } },
    });
    const serialized = orders.map((o) => ({
      id: o.id,
      quoteNumber: o.quoteNumber,
      status: o.status,
      clientName: o.clientName,
      clientPanNo: o.clientPanNo,
      clientPhone: o.clientPhone,
      clientAddress: o.clientAddress,
      clientDistrict: o.clientDistrict,
      orderDate: o.orderDate.toISOString(),
      fieldType: o.fieldType,
      lengthM: o.lengthM,
      widthM: o.widthM,
      areaSqm: o.areaSqm,
      roofShape: o.roofShape,
      columnSpacingM: o.columnSpacingM,
      pipeMaterialType: o.pipeMaterialType,
      includeDrip: o.includeDrip,
      vatEnabled: o.vatEnabled,
      grandTotalNPR: o.grandTotalNPR,
      costPerSqmNPR: o.costPerSqmNPR,
      visualCount: o._count.visuals,
    }));
    return (
      <WorkspaceShell>
        <OrdersDashboard initialOrders={serialized} databaseAvailable />
      </WorkspaceShell>
    );
  } catch (error) {
    console.error("Dashboard database connection unavailable:", error);
    return (
      <WorkspaceShell>
        <OrdersDashboard initialOrders={[]} databaseAvailable={false} />
      </WorkspaceShell>
    );
  }
}
