import assert from "node:assert/strict";
import test from "node:test";
import { recordStockCount, recordSupplierReturn } from "./inventoryApi.js";
import { clearCsrfDetails } from "../../shared/api/httpClient.js";

test("an uncertain stock count can retry with the identical key and frozen payload", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push({ url, options });
    if (writes.length === 1) throw new Error("Connection lost after submission");
    return { ok: true, json: async () => ({ data: { previousQuantity: 60, countedQuantity: 50, delta: -10 } }) };
  };
  const body = { countedQuantity: 50, reason: "Shelf count", version: 7 };
  await assert.rejects(recordStockCount("batch-id", body, "count-key"), error => error.code === "NETWORK_ERROR");
  assert.deepEqual(await recordStockCount("batch-id", body, "count-key"), {
    previousQuantity: 60, countedQuantity: 50, delta: -10,
  });
  assert.equal(writes.length, 2);
  for (const write of writes) {
    assert.equal(write.url, "/api/v1/batches/batch-id/stock-counts");
    assert.equal(write.options.method, "POST");
    assert.equal(write.options.headers["Idempotency-Key"], "count-key");
    assert.equal(write.options.headers["X-CSRF-TOKEN"], "csrf");
    assert.deepEqual(JSON.parse(write.options.body), body);
  }
});

test("stale count response keeps the conflict code for reload and recount", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  globalThis.fetch = async url => url.endsWith("/csrf")
    ? { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) }
    : { ok: false, status: 409, json: async () => ({ code: "VERSION_CONFLICT", message: "Reload and count again." }) };
  await assert.rejects(recordStockCount("batch-id", { countedQuantity: 0, reason: "Empty", version: 7 }, "count-key"),
    error => error.code === "VERSION_CONFLICT" && error.status === 409);
});

test("an unreadable success response keeps the stock count safe to retry", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push(options);
    if (writes.length === 1) return { ok: true, status: 201, json: async () => { throw new SyntaxError("Truncated response"); } };
    return { ok: true, status: 201, json: async () => ({ data: { countedQuantity: 50 } }) };
  };
  const payload = { countedQuantity: 50, reason: "Shelf count", version: 7 };
  await assert.rejects(recordStockCount("batch-id", payload, "same-count-key"), error =>
    error.code === "INVALID_RESPONSE" && error.status === undefined);
  assert.deepEqual(await recordStockCount("batch-id", payload, "same-count-key"), { countedQuantity: 50 });
  assert.equal(writes[0].body, writes[1].body);
  assert.equal(writes[0].headers["Idempotency-Key"], writes[1].headers["Idempotency-Key"]);
});

test("an uncertain supplier return retries the identical key and frozen payload", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  const writes = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/csrf")) return { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) };
    writes.push({ url, options });
    if (writes.length === 1) throw new Error("Connection lost after return");
    return { ok: true, json: async () => ({ data: { quantity: 20, totalCost: "442.00" } }) };
  };
  const body = { quantity: 20, reason: "Damaged cartons", version: 7 };
  await assert.rejects(recordSupplierReturn("batch-id", body, "return-key"), error => error.code === "NETWORK_ERROR");
  assert.deepEqual(await recordSupplierReturn("batch-id", body, "return-key"), { quantity: 20, totalCost: "442.00" });
  assert.equal(writes.length, 2);
  for (const write of writes) {
    assert.equal(write.url, "/api/v1/batches/batch-id/supplier-returns");
    assert.equal(write.options.method, "POST");
    assert.equal(write.options.headers["Idempotency-Key"], "return-key");
    assert.equal(write.options.headers["X-CSRF-TOKEN"], "csrf");
    assert.deepEqual(JSON.parse(write.options.body), body);
  }
});

test("supplier return conflicts remain available for reload", async t => {
  const original = globalThis.fetch;
  clearCsrfDetails();
  t.after(() => { globalThis.fetch = original; clearCsrfDetails(); });
  globalThis.fetch = async url => url.endsWith("/csrf")
    ? { ok: true, json: async () => ({ headerName: "X-CSRF-TOKEN", token: "csrf" }) }
    : { ok: false, status: 409, json: async () => ({ code: "INSUFFICIENT_STOCK", message: "Return quantity exceeds stock." }) };
  await assert.rejects(recordSupplierReturn("batch-id", { quantity: 21, reason: "Supplier issue", version: 7 }, "return-key"),
    error => error.code === "INSUFFICIENT_STOCK" && error.status === 409);
});
