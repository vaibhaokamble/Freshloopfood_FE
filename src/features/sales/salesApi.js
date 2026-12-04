import { apiRequest } from "../../shared/api/httpClient.js";

export function getSaleAvailability(productId, signal) {
  return apiRequest(
    "/sales/availability?productId=" + encodeURIComponent(productId),
    { signal },
  );
}
export function recordSale(createSaleRequest, idempotencyKey) {
  return apiRequest("/sales", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: createSaleRequest,
  });
}
export function getSale(saleId, signal) {
  return apiRequest("/sales/" + saleId, { signal });
}
