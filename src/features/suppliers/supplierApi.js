import { apiRequest } from "../../shared/api/httpClient.js";

export function createSupplier(createSupplierRequest) {
  return apiRequest("/suppliers", {
    method: "POST",
    body: createSupplierRequest,
  });
}

export function updateSupplier(supplierId, updateSupplierRequest) {
  return apiRequest("/suppliers/" + supplierId, {
    method: "PATCH",
    body: updateSupplierRequest,
  });
}
