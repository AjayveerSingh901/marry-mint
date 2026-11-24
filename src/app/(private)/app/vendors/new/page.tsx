import type { Metadata } from "next";
import { VendorEditor } from "@/modules/vendors/components/vendor-editor";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Add vendor | Marry Mint" };

export default function NewVendorPage() {
  return <VendorEditor />;
}
