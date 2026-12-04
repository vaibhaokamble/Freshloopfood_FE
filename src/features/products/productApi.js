import { apiRequest } from "../../shared/api/httpClient.js";

export function createProduct(createProductRequest) {
  return apiRequest("/products", {
    method: "POST",
    body: createProductRequest,
  });
}

export function getProduct(productId, signal) {
  return apiRequest("/products/" + productId, { signal });
}

export function updateProduct(productId, updateProductRequest) {
  return apiRequest("/products/" + productId, {
    method: "PATCH",
    body: updateProductRequest,
  });
}
