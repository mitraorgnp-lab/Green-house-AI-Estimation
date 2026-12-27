import { getMasterCatalog } from "@/lib/master-data";
import { MasterDataManager } from "@/components/MasterDataManager";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  const catalog = await getMasterCatalog();
  return <MasterDataManager initialCatalog={catalog} />;
}
