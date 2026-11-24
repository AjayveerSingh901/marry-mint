import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import { getExpenseSummary } from "@/modules/expenses/server/expense.service";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
export async function GET() {
  try {
    return dataResponse(
      await getExpenseSummary((await cookies()).get(SESSION_COOKIE)?.value),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
