import { requirePageUser } from "@/lib/auth";
import { getMasterCatalog } from "@/lib/master-data";
import { OrderWizardForm } from "@/components/OrderWizardForm";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  await requirePageUser();
  const catalog = await getMasterCatalog();
  return <OrderWizardForm catalog={catalog} mode="create" />;
}
