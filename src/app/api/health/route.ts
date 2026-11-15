import { dataResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  // Liveness only: database and external providers are not part of this scaffold.
  return dataResponse(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
