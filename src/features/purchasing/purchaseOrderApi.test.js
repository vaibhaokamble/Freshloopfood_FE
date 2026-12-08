import assert from "node:assert/strict";
import test from "node:test";
import { createPurchaseOrder, getPurchaseOrder, cancelPurchaseOrder } from "./purchaseOrderApi.js";
import { receiveStock, getBatch } from "../inventory/inventoryApi.js";
import { clearCsrfDetails, listRecords } from "../../shared/api/httpClient.js";

test("purchase orders and linked receipts send matching backend fields and CSRF", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push({ url, ...options });
    return { ok: true, json: async () => ({ data: { id: "order-id", remainingQuantity: 20 } }) };
  };
  const order = { reference: "PO-50", productId: "product-id", supplierId: "supplier-id", quantity: 50 };
  await createPurchaseOrder(order, "order-key");
  const receipt = { productId: "product-id", supplierId: "supplier-id", purchaseOrderId: "order-id",
    batchCode: "FIRST", quantity: 30, unitCost: "22.00", receivedOn: "2026-12-07", expiresOn: "2026-12-14" };
  await receiveStock(receipt, "delivery-key");
  assert.equal(writes[0].url, "/api/v1/purchase-orders");
  assert.deepEqual(JSON.parse(writes[0].body), order);
  assert.equal(writes[1].url, "/api/v1/receipts");
  assert.deepEqual(JSON.parse(writes[1].body), receipt);
  assert.equal(writes[0].headers["Idempotency-Key"], "order-key");
  assert.equal(writes[1].headers["Idempotency-Key"], "delivery-key");
  for (const write of writes) {
    assert.equal(write.method, "POST"); assert.equal(write.headers["X-CSRF-TOKEN"], "csrf");
    assert.equal(write.credentials, "same-origin");
  }
  assert.deepEqual(await getPurchaseOrder("order-id"), { id: "order-id", remainingQuantity: 20 });
  assert.equal(writes[2].method, "GET");
  assert.equal(writes[2].url, "/api/v1/purchase-orders/order-id");
});

test("an unconfirmed order retries the original key and payload", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push(options);
    if (writes.length === 1) throw new Error("Connection lost after commit");
    return { ok: true, json: async () => ({ data: { id: "same-order" } }) };
  };
  const order = { reference: "PO-50", productId: "product-id", supplierId: "supplier-id", quantity: 50 };
  await assert.rejects(createPurchaseOrder(order, "same-key"), error => error.code === "NETWORK_ERROR");
  assert.deepEqual(await createPurchaseOrder(order, "same-key"), { id: "same-order" });
  assert.deepEqual(writes[0], writes[1]);
});

test("an excess receipt preserves the server's remaining quantity error", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  globalThis.fetch = async url => url.endsWith("/csrf")
    ? { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) }
    : { ok: false, status: 409, json: async () => ({ code: "ORDER_QUANTITY_EXCEEDED", message: "This order has 20 packets remaining." }) };
  await assert.rejects(receiveStock({ purchaseOrderId: "order-id", quantity: 21 }, "excess"), error =>
    error.status === 409 && error.code === "ORDER_QUANTITY_EXCEEDED" && error.message.includes("20 packets"));
});

test("cancellation retries keep the order, reason, version and request key unchanged", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push({ url, ...options });
    if (writes.length === 1) throw new Error("Connection lost after cancellation committed");
    return { ok: true, json: async () => ({ data: { status: "CANCELLED", receivedQuantity: 30, cancelledQuantity: 20, remainingQuantity: 0 } }) };
  };
  const request = { reason: "Supplier out of stock", version: 7 };
  await assert.rejects(cancelPurchaseOrder("order-id", request, "cancel-key"), error => error.code === "NETWORK_ERROR");
  assert.equal((await cancelPurchaseOrder("order-id", request, "cancel-key")).cancelledQuantity, 20);
  assert.deepEqual(writes[0], writes[1]);
  assert.equal(writes[0].url, "/api/v1/purchase-orders/order-id/cancel");
  assert.equal(writes[0].method, "POST");
  assert.equal(writes[0].headers["Idempotency-Key"], "cancel-key");
  assert.equal(writes[0].headers["X-CSRF-TOKEN"], "csrf");
  assert.equal(writes[0].credentials, "same-origin");
  assert.deepEqual(JSON.parse(writes[0].body), request);
});

test("a changed order preserves the version conflict so cancellation requires a fresh review", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  globalThis.fetch = async url => url.endsWith("/csrf")
    ? { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) }
    : { ok: false, status: 409, json: async () => ({ code: "VERSION_CONFLICT", message: "Reload and review the remaining quantity." }) };
  await assert.rejects(cancelPurchaseOrder("order-id", { reason: "Stop", version: 7 }, "cancel-key"), error =>
    error.code === "VERSION_CONFLICT" && error.status === 409);
});

test("delivery history reads a page and follows its batch ID without changing receipt quantities or cost precision", async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url === "/api/v1/batches/actual-batch-id")
      return { ok: true, json: async () => ({ data: { id: "actual-batch-id", availableQuantity: 5 } }) };
    assert.equal(url, "/api/v1/purchase-orders/order-id/deliveries?page=1&size=5");
    return { ok: true, json: async () => ({ data: {
      order: { id: "order-id", orderedQuantity: 50, receivedQuantity: 50, cancelledQuantity: 0, remainingQuantity: 0 },
      items: [{ receiptId: "receipt-id", batchId: "actual-batch-id", batchCode: "MILK-A", quantity: 30, unitCost: "22.10", totalCost: "663.00" }],
      page: 1, size: 5, totalElements: 6, totalPages: 2,
    } }) };
  };
  const controller = new AbortController();
  const history = await listRecords("purchase-orders/order-id/deliveries", { page: 1, size: 5 }, controller.signal);
  const batch = await getBatch(history.items[0].batchId);
  assert.equal(batch.availableQuantity, 5); assert.equal(history.items[0].quantity, 30);
  assert.equal(history.items[0].unitCost, "22.10"); assert.equal(history.items[0].totalCost, "663.00");
  assert.equal(history.order.receivedQuantity, 50); assert.equal(history.totalPages, 2);
  assert.equal(requests[0].options.signal, controller.signal);
  for (const { options } of requests) {
    assert.equal(options.method, "GET"); assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers["X-CSRF-TOKEN"], undefined);
  }
});

test("unavailable order history keeps authorization and not-found errors for the drawer", async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  for (const status of [403, 404]) {
    const code = status === 403 ? "FORBIDDEN" : "NOT_FOUND";
    globalThis.fetch = async () => ({ ok: false, status, json: async () => ({ code, message: "Order history unavailable." }) });
    await assert.rejects(listRecords("purchase-orders/unknown/deliveries", { page: 0, size: 5 }), error => error.status === status && error.code === code);
  }
});
