import { listRecords } from "../../shared/api/httpClient.js";

export function getDashboard(filters, signal) {
  return listRecords("dashboard", filters, signal);
}
