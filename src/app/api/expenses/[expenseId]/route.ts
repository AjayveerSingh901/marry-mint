import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  deleteExpense,
  getExpense,
  updateExpense,
} from "@/modules/expenses/server/expense.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
type Context = { params: Promise<{ expenseId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { expenseId } = await params;
    return dataResponse(
      await getExpense((await cookies()).get(SESSION_COOKIE)?.value, expenseId),
      { headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const input = await readSameOriginJson(request);
    const { expenseId } = await params;
    return dataResponse(
      await updateExpense(
        (await cookies()).get(SESSION_COOKIE)?.value,
        expenseId,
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
    const { expenseId } = await params;
    await deleteExpense(
      (await cookies()).get(SESSION_COOKIE)?.value,
      expenseId,
      input,
    );
    return Response.json({ success: true }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}
