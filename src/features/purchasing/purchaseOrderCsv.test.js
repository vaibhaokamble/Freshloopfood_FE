import assert from "node:assert/strict";
import test from "node:test";
import { filterOrdersByCreatedDate, toCsv } from "./purchaseOrderCsv.js";

test("CSV export escapes commas, quotes and line breaks", () => {
  assert.equal(toCsv(["Reference", "Supplier"], [["PO-1", 'Fresh, "Foods"']]),
    'Reference,Supplier\r\nPO-1,"Fresh, ""Foods"""\r\n');
});

test("date range filters orders by their creation date", () => {
  const orders = [{ reference: "A", createdAt: "2026-12-01T10:00:00Z" }, { reference: "B", createdAt: "2026-12-10T10:00:00Z" }];
  assert.deepEqual(filterOrdersByCreatedDate(orders, "2026-12-02", "2026-12-10").map(order => order.reference), ["B"]);
});
