import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { getVendorEditor } from "../server/vendor.service";
import { VendorForm } from "./vendor-form";

export async function VendorEditor({ vendorId }: { vendorId?: string }) {
  const view = await getVendorEditor(
    (await cookies()).get(SESSION_COOKIE)?.value,
    vendorId,
  ).catch(eventPageError);
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="vendors"
    >
      <VendorForm
        vendor={view.vendor}
        weddingId={view.wedding.id}
        events={view.events}
        paidPaise={view.paidPaise}
        recentExpenses={view.recentExpenses}
      />
    </WorkspaceShell>
  );
}
