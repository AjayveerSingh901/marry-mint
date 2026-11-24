import type { Metadata } from "next";
import { VendorEditor } from "@/modules/vendors/components/vendor-editor";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Edit vendor | Marry Mint" };

export default async function EditVendorPage({
  params,
}: {
  params: Promise<{ vendorId: string }>;
}) {
  return <VendorEditor vendorId={(await params).vendorId} />;
}
