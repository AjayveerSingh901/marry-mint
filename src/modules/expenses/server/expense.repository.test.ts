import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expenseQuerySchema, type ExpenseInput } from "../contracts";
import {
  deleteExpenseRecord,
  expenseSummaryForWedding,
  insertExpense,
  listExpensesForWedding,
  updateExpenseRecord,
} from "./expense.repository";

const mocks = vi.hoisted(() => {
  const session = {};
  return {
    session,
    transaction: vi.fn((operation: (session: object) => unknown) =>
      operation(session),
    ),
    member: vi.fn(),
    parent: vi.fn(),
    event: vi.fn(),
    vendor: vi.fn(),
    vendors: vi.fn(),
    aggregate: vi.fn(),
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
});
vi.mock("@/modules/weddings/server/models", () => ({
  Wedding: { findOneAndUpdate: mocks.parent },
  WeddingMembership: { findOne: mocks.member },
}));
vi.mock("@/modules/events/server/model", () => ({
  Event: { findOne: mocks.event },
}));
vi.mock("@/modules/vendors/server/model", () => ({
  Vendor: { findOne: mocks.vendor, find: mocks.vendors },
}));
vi.mock("@/modules/vendors/server/storage", () => ({
  ensureVendorStorage: async () => undefined,
}));
vi.mock("./storage", () => ({
  ensureExpenseStorage: async () => ({
    connection: { transaction: mocks.transaction },
  }),
}));
vi.mock("./model", () => ({
  Expense: {
    aggregate: mocks.aggregate,
    create: mocks.create,
    find: mocks.find,
    findOne: mocks.findOne,
    countDocuments: mocks.count,
    findOneAndUpdate: mocks.update,
    deleteOne: mocks.remove,
  },
}));

const actor = { userId: "a".repeat(24), weddingId: "b".repeat(24) };
const expenseId = "c".repeat(24);
const eventId = "d".repeat(24);
const vendorId = "e".repeat(24);
const membershipId = new Types.ObjectId();
const fields: ExpenseInput = {
  title: "Venue payment",
  category: "VENUE",
  expenseDate: "2026-11-24",
  amountPaise: 6500000,
  currency: "INR",
  notes: "",
};
const stored = {
  ...fields,
  _id: expenseId,
  expenseDate: new Date("2026-11-24T00:00:00Z"),
  __v: 2,
};

function query<T>(record: T) {
  return {
    session: () => query(record),
    select: () => query(record),
    sort: () => query(record),
    lean: async () => record,
  };
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.member.mockReturnValue(query({ _id: membershipId }));
  mocks.parent.mockReturnValue(query({ _id: actor.weddingId }));
  mocks.event.mockReturnValue(query(null));
  mocks.vendor.mockReturnValue(query(null));
  mocks.aggregate.mockReturnValue({ session: async () => [] });
  mocks.create.mockResolvedValue([stored]);
  mocks.findOne.mockReturnValue(query(stored));
});

describe("expense persistence", () => {
  it("rejects adding foreign or archived vendors before recording an expense", async () => {
    await expect(
      insertExpense(actor, { ...fields, vendorId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.vendor).toHaveBeenCalledExactlyOnceWith({
      weddingId: actor.weddingId,
      _id: vendorId,
      archivedAt: null,
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("records a payment linked to an active vendor using the paid amount", async () => {
    mocks.vendor.mockReturnValue(
      query({ _id: vendorId, name: "Caterer", totalAgreedCostPaise: 8000000 }),
    );
    mocks.create.mockResolvedValue([{ ...stored, vendorId }]);
    await expect(
      insertExpense(actor, { ...fields, vendorId }),
    ).resolves.toMatchObject({
      amountPaise: fields.amountPaise,
      vendorId,
      vendor: { id: vendorId, name: "Caterer", archivedAt: null },
    });
    expect(mocks.create).toHaveBeenCalledWith(
      [expect.objectContaining({ vendorId, amountPaise: fields.amountPaise })],
      { session: mocks.session },
    );
  });

  it("retains an existing archived vendor on edits and permits unlinking", async () => {
    const archivedAt = new Date("2026-11-24T01:00:00Z");
    mocks.findOne.mockReturnValue(query({ ...stored, vendorId }));
    mocks.vendor.mockReturnValue(
      query({ _id: vendorId, name: "Caterer", archivedAt }),
    );
    mocks.update
      .mockReturnValueOnce(query({ ...stored, vendorId, __v: 3 }))
      .mockReturnValueOnce(query({ ...stored, vendorId: null, __v: 3 }));
    await expect(
      updateExpenseRecord(actor, expenseId, 2, { title: "Advance", vendorId }),
    ).resolves.toMatchObject({
      vendor: { archivedAt: archivedAt.toISOString() },
    });
    expect(mocks.vendor).toHaveBeenCalledExactlyOnceWith({
      weddingId: actor.weddingId,
      _id: vendorId,
    });
    await expect(
      updateExpenseRecord(actor, expenseId, 2, { vendorId: null }),
    ).resolves.toMatchObject({ vendorId: null, vendor: null });
    expect(mocks.vendor).toHaveBeenCalledTimes(1);
  });
  it("scopes event references and rejects a foreign or archived event before writing", async () => {
    await expect(
      insertExpense(actor, { ...fields, eventId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.event).toHaveBeenCalledWith({
      weddingId: actor.weddingId,
      _id: eventId,
      archivedAt: null,
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("gets the creator from membership, keeps the payment date stable, and checks the precision of the total", async () => {
    expect(await insertExpense(actor, fields)).toMatchObject({
      expenseDate: fields.expenseDate,
      amountPaise: fields.amountPaise,
    });
    expect(mocks.create).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          weddingId: actor.weddingId,
          createdByMembershipId: membershipId,
          expenseDate: stored.expenseDate,
        }),
      ],
      { session: mocks.session },
    );
    mocks.create.mockClear();
    mocks.aggregate.mockReturnValue({
      session: async () => [{ total: Number.MAX_SAFE_INTEGER }],
    });
    await expect(insertExpense(actor, fields)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects edits and confirmed deletes with a stale version", async () => {
    await expect(
      updateExpenseRecord(actor, expenseId, 1, { title: "Updated" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(
      deleteExpenseRecord(actor, expenseId, 1),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(mocks.findOne).toHaveBeenCalledWith({
      _id: expenseId,
      weddingId: actor.weddingId,
    });
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("returns not found for an expense outside the active wedding", async () => {
    mocks.findOne.mockReturnValue(query(null));
    await expect(
      deleteExpenseRecord(actor, expenseId, 2),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("updates and deletes records within the wedding using the current version", async () => {
    mocks.update.mockReturnValue(
      query({ ...stored, title: "Updated", __v: 3 }),
    );
    mocks.remove.mockResolvedValue({ deletedCount: 1 });
    expect(
      await updateExpenseRecord(actor, expenseId, 2, { title: "Updated" }),
    ).toMatchObject({ title: "Updated", version: 3 });
    expect(mocks.update).toHaveBeenCalledWith(
      { _id: expenseId, weddingId: actor.weddingId, __v: 2 },
      { $set: { title: "Updated" }, $inc: { __v: 1 } },
      { session: mocks.session, runValidators: true, returnDocument: "after" },
    );
    mocks.findOne.mockReturnValue(query({ ...stored, __v: 3 }));
    await deleteExpenseRecord(actor, expenseId, 3);
    expect(mocks.remove).toHaveBeenCalledWith(
      { _id: expenseId, weddingId: actor.weddingId, __v: 3 },
      { session: mocks.session },
    );
  });

  it("uses inclusive date filters and a deterministic newest-date-first order", async () => {
    const sort = vi.fn(() => ({
      skip: () => ({ limit: () => query([stored]) }),
    }));
    mocks.find.mockReturnValue({ sort });
    mocks.count.mockResolvedValue(1);
    const filters = expenseQuerySchema.parse({
      from: "2026-11-24",
      to: "2026-11-24",
      category: "VENUE",
    });
    const list = await listExpensesForWedding(actor.weddingId, filters);
    expect(mocks.find).toHaveBeenCalledWith({
      weddingId: actor.weddingId,
      category: "VENUE",
      expenseDate: { $gte: stored.expenseDate, $lte: stored.expenseDate },
    });
    expect(sort).toHaveBeenCalledWith({ expenseDate: -1, _id: -1 });
    expect(list.pagination.total).toBe(1);
  });

  it("adds up all categories for only the active wedding", async () => {
    mocks.aggregate.mockResolvedValue([
      { _id: "VENUE", amountPaise: 6500000 },
      { _id: "CATERING", amountPaise: 3500050 },
    ]);
    const summary = await expenseSummaryForWedding(actor.weddingId);
    expect(mocks.aggregate.mock.calls[0][0][0]).toEqual({
      $match: { weddingId: new Types.ObjectId(actor.weddingId) },
    });
    expect(summary).toMatchObject({
      totalExpensePaise: 10000050,
      currency: "INR",
    });
  });
});
