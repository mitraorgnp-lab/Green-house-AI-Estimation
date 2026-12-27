import { getMasterCatalog } from "@/lib/master-data";
import { MasterDataManager } from "@/components/MasterDataManager";
import { PrototypeNotice } from "@/components/PrototypeNotice";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  try {
    const catalog = await getMasterCatalog();
    return <MasterDataManager initialCatalog={catalog} />;
  } catch (error) {
    console.error("Master data unavailable in prototype:", error);
    return (
      <PrototypeNotice title="Material catalogue is not connected yet">
        GI/MS pipe, greenhouse film, insect net, accessories and irrigation rates will appear here after the PostgreSQL catalogue is configured and verified. No sample supplier rates are presented as approved AAGAMI prices.
      </PrototypeNotice>
    );
  }
}
