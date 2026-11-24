import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/modules/auth/server/session";
import {
  createExpense,
  getExpenseList,
} from "@/modules/expenses/server/expense.service";
import { readSameOriginJson } from "@/server/http/json-request";
import { dataResponse, errorResponse } from "@/server/http/responses";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  try {
    const { expenses, pagination } = await getExpenseList(
      (await cookies()).get(SESSION_COOKIE)?.value,
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return Response.json({ data: expenses, pagination }, { headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = await readSameOriginJson(request);
    const expense = await createExpense(
      (await cookies()).get(SESSION_COOKIE)?.value,
      input,
    );
    return dataResponse(expense, { status: 201, headers });
  } catch (error) {
    return errorResponse(error);
  }
}
