import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  deleteVendor,
  getVendor,
  updateVendor,
} from "@/modules/vendors/server/vendor.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
type Context = { params: Promise<{ vendorId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { vendorId } = await params;
    return dataResponse(
      await getVendor((await cookies()).get(SESSION_COOKIE)?.value, vendorId),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request);
    const { vendorId } = await params;
    return dataResponse(
      await updateVendor(
        (await cookies()).get(SESSION_COOKIE)?.value,
        vendorId,
        input,
      ),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request);
    const { vendorId } = await params;
    await deleteVendor(
      (await cookies()).get(SESSION_COOKIE)?.value,
      vendorId,
      input,
    );
    return Response.json({ success: true }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}
