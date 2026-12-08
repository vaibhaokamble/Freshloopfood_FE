import assert from "node:assert/strict";
import test from "node:test";
import { findDraftProduct, suggestedOrderQuantity } from "./purchaseOrderDraft.js";

test("suggested order quantity never falls below one", () => {
  assert.equal(suggestedOrderQuantity(0), 1);
  assert.equal(suggestedOrderQuantity(null), 1);
  assert.equal(suggestedOrderQuantity(12), 12);
  assert.equal(suggestedOrderQuantity(24, 10), 14);
  assert.equal(suggestedOrderQuantity(24, 30), 1);
});

test("inactive alert products fall back to a normal product selection", () => {
  assert.equal(findDraftProduct([{ id: "product-1", active: false, reorderPoint: 8 }], [], { productId: "product-1" }), null);
  assert.deepEqual(findDraftProduct([{ id: "product-2", active: true, reorderPoint: 8, unit: "packet" }], [], { productId: "product-2" }), {
    productId: "product-2",
    quantity: 8,
    supplierId: "",
    defaultQuantity: 8,
    outstandingQuantity: 0,
    unit: "packet",
  });
});

test("draft selects an active preferred supplier and default quantity", () => {
  assert.deepEqual(findDraftProduct(
    [{ id: "product-3", active: true, unit: "packet", reorderPoint: 2, defaultOrderQuantity: 24, preferredSupplierId: "supplier-1" }],
    [{ id: "supplier-1", active: true }],
    { productId: "product-3" },
  ), { productId: "product-3", supplierId: "supplier-1", quantity: 24, defaultQuantity: 24, outstandingQuantity: 0, unit: "packet" });
});

test("draft subtracts remaining open purchase orders for the same product", () => {
  assert.deepEqual(findDraftProduct(
    [{ id: "product-4", active: true, unit: "packet", reorderPoint: 2, defaultOrderQuantity: 24, preferredSupplierId: "supplier-1" }],
    [{ id: "supplier-1", active: true }],
    { productId: "product-4" },
    [{ productId: "product-4", remainingQuantity: 10, status: "OPEN" }],
  ), {
    productId: "product-4",
    supplierId: "supplier-1",
    quantity: 14,
    defaultQuantity: 24,
    outstandingQuantity: 10,
    unit: "packet",
  });
});
