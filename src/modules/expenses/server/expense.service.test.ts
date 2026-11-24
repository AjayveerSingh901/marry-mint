import { beforeEach, expect, it, vi } from "vitest";
import { getPlanningWorkspace } from "@/modules/weddings/server/workspace-access";
import { AppError } from "@/server/http/errors";
import {
  createExpense,
  getExpenseList,
  getExpenseSummary,
} from "./expense.service";
import {
  expenseSummaryForWedding,
  insertExpense,
  listExpensesForWedding,
} from "./expense.repository";

vi.mock("@/modules/weddings/server/workspace-access", () => ({
  getPlanningWorkspace: vi.fn(),
}));
vi.mock("./expense.repository", () => ({
  listExpensesForWedding: vi.fn(),
  expenseSummaryForWedding: vi.fn(),
  insertExpense: vi.fn(),
}));
const weddingId = "b".repeat(24);
const payment = {
  title: "Venue advance",
  category: "VENUE",
  amountPaise: 1500050,
  expenseDate: "2026-11-24",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getPlanningWorkspace).mockResolvedValue({
    user: { id: "user" },
    wedding: { id: weddingId, role: "MANAGER" },
  } as never);
});

it("scopes summary and filtered reads to the wedding resolved from the session", async () => {
  await getExpenseList("member-session", { category: "VENUE" });
  await getExpenseSummary("member-session");
  expect(listExpensesForWedding).toHaveBeenCalledWith(weddingId, {
    category: "VENUE",
    page: 1,
    limit: 20,
  });
  expect(expenseSummaryForWedding).toHaveBeenCalledExactlyOnceWith(weddingId);
});

it("blocks a stale creation form after a wedding is replaced", async () => {
  await expect(
    createExpense("member-session", {
      ...payment,
      expectedWeddingId: "c".repeat(24),
    }),
  ).rejects.toMatchObject({ code: "WEDDING_CHANGED" });
  expect(insertExpense).not.toHaveBeenCalled();
});

it("accepts a paid expense from a current workspace Manager", async () => {
  await createExpense("member-session", {
    ...payment,
    expectedWeddingId: weddingId,
  });
  expect(insertExpense).toHaveBeenCalledExactlyOnceWith(
    { userId: "user", weddingId },
    payment,
  );
});

it("denies unauthenticated reads and writes before touching expense storage", async () => {
  vi.mocked(getPlanningWorkspace).mockRejectedValue(
    new AppError("UNAUTHORIZED", "Sign in.", 401),
  );
  await expect(getExpenseSummary(undefined)).rejects.toMatchObject({
    status: 401,
  });
  await expect(createExpense(undefined, payment)).rejects.toMatchObject({
    status: 401,
  });
  expect(expenseSummaryForWedding).not.toHaveBeenCalled();
  expect(insertExpense).not.toHaveBeenCalled();
});
