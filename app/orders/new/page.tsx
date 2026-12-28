import { getMasterCatalog } from "@/lib/master-data";
import { DEFAULT_AGENT_CATALOG } from "@/lib/default-agent-catalog";
import { OrderWizardForm } from "@/components/OrderWizardForm";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  try {
    const catalog = await getMasterCatalog();
    const hydratedCatalog = {
      ...catalog,
      pipes: catalog.pipes.length > 0 ? catalog.pipes : DEFAULT_AGENT_CATALOG.pipes,
      polymers:
        catalog.polymers.length > 0 ? catalog.polymers : DEFAULT_AGENT_CATALOG.polymers,
      meshes: catalog.meshes.length > 0 ? catalog.meshes : DEFAULT_AGENT_CATALOG.meshes,
      accessories:
        catalog.accessories.length > 0
          ? catalog.accessories
          : DEFAULT_AGENT_CATALOG.accessories,
      drips: catalog.drips.length > 0 ? catalog.drips : DEFAULT_AGENT_CATALOG.drips,
      sensors:
        catalog.sensors && catalog.sensors.length > 0
          ? catalog.sensors
          : DEFAULT_AGENT_CATALOG.sensors,
    };
    return (
      <WorkspaceShell>
        <OrderWizardForm catalog={hydratedCatalog} mode="create" databaseConnected />
      </WorkspaceShell>
    );
  } catch (error) {
    console.warn("Full BOQ wizard running with default local catalog:", error);
    return (
      <WorkspaceShell>
        <OrderWizardForm
          catalog={DEFAULT_AGENT_CATALOG}
          mode="create"
          databaseConnected={false}
        />
      </WorkspaceShell>
    );
  }
}
