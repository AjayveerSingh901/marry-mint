import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { eventPageError } from "@/modules/events/server/page-error";
import {
  VendorList,
  vendorListHref,
} from "@/modules/vendors/components/vendor-list";
import { getVendorsView } from "@/modules/vendors/server/vendor.service";
import { WorkspaceShell } from "@/modules/weddings/components/workspace-shell";
import { AppError } from "@/server/http/errors";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "My Vendors | Marry Mint" };

export default async function VendorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  let filterError: string | undefined;
  const params = await searchParams;
  const view = await getVendorsView(token, params).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "VALIDATION_ERROR") {
      filterError =
        "Check your search, category, or linked event filters and try again.";
      return getVendorsView(
        token,
        params.includeArchived === "true" ? { includeArchived: "true" } : {},
      ).catch(eventPageError);
    }
    return eventPageError(error);
  });
  const lastPage = Math.max(view.pagination.totalPages, 1);
  if (view.pagination.page > lastPage)
    redirect(vendorListHref(view.filters, lastPage));
  return (
    <WorkspaceShell
      wedding={view.wedding}
      userName={view.user.name}
      activeSection="vendors"
    >
      <VendorList {...view} filterError={filterError} />
    </WorkspaceShell>
  );
}
