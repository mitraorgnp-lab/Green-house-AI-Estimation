import { getMasterCatalog } from "@/lib/master-data";
import { OrderWizardForm } from "@/components/OrderWizardForm";
import { PrototypeNotice } from "@/components/PrototypeNotice";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  try {
    const catalog = await getMasterCatalog();
    return <OrderWizardForm catalog={catalog} mode="create" />;
  } catch (error) {
    console.error("Order wizard unavailable in prototype:", error);
    return (
      <PrototypeNotice title="Quotation workspace is awaiting database setup">
        The greenhouse estimation workflow is part of this prototype, but saving a real quotation requires a verified PostgreSQL database and approved AAGAMI material rates. This page is intentionally read-only until those connections are ready.
      </PrototypeNotice>
    );
  }
}
