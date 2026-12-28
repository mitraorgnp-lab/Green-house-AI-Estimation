import { getMasterCatalog } from "@/lib/master-data";
import { OrderWizardForm } from "@/components/OrderWizardForm";
import { PrototypeNotice } from "@/components/PrototypeNotice";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  try {
    const catalog = await getMasterCatalog();
    return (
      <WorkspaceShell>
        <OrderWizardForm catalog={catalog} mode="create" />
      </WorkspaceShell>
    );
  } catch (error) {
    console.error("Order wizard unavailable in prototype:", error);
    return (
      <WorkspaceShell>
        <PrototypeNotice title="Quotation workspace is awaiting database setup">
          The greenhouse estimation workflow requires a connected database and approved material rates before saving quotations.
        </PrototypeNotice>
      </WorkspaceShell>
    );
  }
}
