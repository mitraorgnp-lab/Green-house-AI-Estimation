import { getMasterCatalog } from "@/lib/master-data";
import { MasterDataManager } from "@/components/MasterDataManager";
import { PrototypeNotice } from "@/components/PrototypeNotice";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  try {
    const catalog = await getMasterCatalog();
    return (
      <WorkspaceShell>
        <MasterDataManager initialCatalog={catalog} />
      </WorkspaceShell>
    );
  } catch (error) {
    console.error("Master data unavailable in prototype:", error);
    return (
      <WorkspaceShell>
        <PrototypeNotice title="Material catalogue is not connected yet">
          GI/MS pipe, greenhouse film, insect net, accessories and irrigation rates will appear here after the database catalogue is configured and verified.
        </PrototypeNotice>
      </WorkspaceShell>
    );
  }
}
