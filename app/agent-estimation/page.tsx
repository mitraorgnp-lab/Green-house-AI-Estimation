import { getMasterCatalog } from "@/lib/master-data";
import { DEFAULT_AGENT_CATALOG } from "@/lib/default-agent-catalog";
import { mergeCatalogWithDefaults } from "@/lib/local-store";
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
    const hydratedCatalog = mergeCatalogWithDefaults(catalog, DEFAULT_AGENT_CATALOG);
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
