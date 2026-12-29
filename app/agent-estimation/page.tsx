import { getMasterCatalog } from "@/lib/master-data";
import { DEFAULT_AGENT_CATALOG } from "@/lib/default-agent-catalog";
import { AgentEstimationStudio } from "@/components/AgentEstimationStudio";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import "./estimation.css";
import "./options.css";
import "./viewer.css";
import "./engineering.css";

export const dynamic = "force-dynamic";

export default async function AgentEstimationPage() {
  try {
    const catalog = await getMasterCatalog();
    const hydratedCatalog = {
      ...catalog,
      pipes: catalog.pipes.length > 0 ? catalog.pipes : DEFAULT_AGENT_CATALOG.pipes,
      polymers:
        catalog.polymers.length > 0 ? catalog.polymers : DEFAULT_AGENT_CATALOG.polymers,
      meshes: catalog.meshes.length > 0 ? catalog.meshes : DEFAULT_AGENT_CATALOG.meshes,
      drips: catalog.drips.length > 0 ? catalog.drips : DEFAULT_AGENT_CATALOG.drips,
      sensors:
        catalog.sensors && catalog.sensors.length > 0
          ? catalog.sensors
          : DEFAULT_AGENT_CATALOG.sensors,
    };
    return (
      <WorkspaceShell>
        <AgentEstimationStudio
          initialCatalog={hydratedCatalog}
          databaseConnected
        />
      </WorkspaceShell>
    );
  } catch (error) {
    console.warn("Agent Estimation running with default rate catalog:", error);
    return (
      <WorkspaceShell>
        <AgentEstimationStudio
          initialCatalog={DEFAULT_AGENT_CATALOG}
          databaseConnected={false}
        />
      </WorkspaceShell>
    );
  }
}
