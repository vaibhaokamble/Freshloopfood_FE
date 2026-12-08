import { apiRequest, listRecords } from "../../shared/api/httpClient.js";

export function getReceivingContext(signal) {
  return apiRequest("/receipts/context", { signal });
}

export function receiveStock(createReceiptRequest, idempotencyKey) {
  return apiRequest("/receipts", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: createReceiptRequest,
  });
}

export function getBatch(batchId, signal) {
  return apiRequest("/batches/" + batchId, { signal });
}

export function updateBatchStatus(batchId, updateBatchStatusRequest) {
  return apiRequest("/batches/" + batchId + "/status", {
    method: "PATCH",
    body: updateBatchStatusRequest,
  });
}

export function recordStockCount(batchId, body, key) {
  return apiRequest("/batches/" + batchId + "/stock-counts", {
    method: "POST", headers: { "Idempotency-Key": key }, body,
  });
}

export function recordSupplierReturn(batchId, body, key) {
  return apiRequest("/batches/" + batchId + "/supplier-returns", {
    method: "POST", headers: { "Idempotency-Key": key }, body,
  });
}

export function listSupplierReturns(batchId, filters, signal) {
  return listRecords("batches/" + batchId + "/supplier-returns", filters, signal);
}

export async function loadCatalogOptions(resource, signal, filters = {}) {
  const firstPage = await listRecords(resource, { ...filters, size: 100, page: 0 }, signal);
  const records = [...firstPage.items];
  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const nextPage = await listRecords(resource, { ...filters, size: 100, page }, signal);
    records.push(...nextPage.items);
  }
  return records;
}
