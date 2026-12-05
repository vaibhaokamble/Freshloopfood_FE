import { apiRequest, listRecords } from "../../shared/api/httpClient.js";

export function listAlerts(filters, signal) {
  return listRecords("alerts", filters, signal);
}

export function reviewAlert(alertId, review) {
  return apiRequest(`/alerts/${alertId}/review`, { method: "PATCH", body: review });
}

export function getAlertHistory(alertId, page = 0, signal) {
  return listRecords(`alerts/${alertId}/history`, { page, size: 10 }, signal);
}
