import { apiRequest } from "../../shared/api/httpClient.js";

export function recordWaste(disposal, idempotencyKey) {
  return apiRequest("/waste", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: disposal,
  });
}

export function getWaste(wasteId, signal) {
  return apiRequest("/waste/" + wasteId, { signal });
}
