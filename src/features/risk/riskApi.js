import { apiRequest, listRecords } from "../../shared/api/httpClient.js";

export function runAnalysis() {
  return apiRequest("/analysis-runs", { method: "POST", body: {} });
}

export function getLatestAnalysis(signal) {
  return apiRequest("/analysis-runs/latest", { signal });
}

export function listRiskBatches(filters, signal) {
  return listRecords("risk", filters, signal);
}
