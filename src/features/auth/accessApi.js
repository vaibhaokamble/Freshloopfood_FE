import { apiRequest } from "../../shared/api/httpClient.js";

export const roleLabels = {
  ADMIN: "Store owner", MANAGER: "Storekeeper", CLERK: "Cashier",
  SUPPLIER: "Supplier", CUSTOMER: "Customer",
};
export function inspectInvitation(token) {
  return apiRequest("/auth/invitations/inspect", { method: "POST", body: { token } });
}
export function acceptInvitation(token, account) {
  return apiRequest("/auth/invitations/accept", { method: "POST", body: { token, account } });
}
export function customerStore(storeId) {
  return apiRequest("/auth/customer-store/" + encodeURIComponent(storeId));
}
export function registerCustomer(storeId, email, account) {
  return apiRequest("/auth/customer-signup", { method: "POST", body: { storeId, email, account } });
}
export function accessLink(kind, value) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = new URLSearchParams({ [kind]: value }).toString();
  return url.toString();
}
export function linkValue(input, key) {
  try {
    const url = new URL(input);
    return new URLSearchParams(url.hash.slice(1)).get(key) || "";
  } catch { return input.trim(); }
}
