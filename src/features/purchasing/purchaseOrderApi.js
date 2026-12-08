import { apiRequest } from "../../shared/api/httpClient.js";

export function createPurchaseOrder(body, key) {
  return apiRequest("/purchase-orders", { method: "POST", headers: { "Idempotency-Key": key }, body });
}

export function getPurchaseOrder(id, signal) {
  return apiRequest("/purchase-orders/" + id, { signal });
}

export function cancelPurchaseOrder(id, body, key) {
  return apiRequest("/purchase-orders/" + id + "/cancel", {
    method: "POST", headers: { "Idempotency-Key": key }, body,
  });
}
