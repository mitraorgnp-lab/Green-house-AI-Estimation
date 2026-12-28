import { getMasterCatalog } from "@/lib/master-data";
import { DEFAULT_AGENT_CATALOG } from "@/lib/default-agent-catalog";
import { MasterDataManager } from "@/components/MasterDataManager";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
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
        <MasterDataManager initialCatalog={hydratedCatalog} databaseConnected />
      </WorkspaceShell>
    );
  } catch (error) {
    console.warn("Master data running with default local catalog:", error);
    return (
      <WorkspaceShell>
        <MasterDataManager
          initialCatalog={DEFAULT_AGENT_CATALOG}
          databaseConnected={false}
        />
      </WorkspaceShell>
    );
  }
}
