import { requirePageUser } from "@/lib/auth";
import { getMasterCatalog } from "@/lib/master-data";
import { MasterDataManager } from "@/components/MasterDataManager";

export const dynamic = "force-dynamic";

export default async function MasterDataPage() {
  await requirePageUser();
  const catalog = await getMasterCatalog();
  return <MasterDataManager initialCatalog={catalog} />;
}
