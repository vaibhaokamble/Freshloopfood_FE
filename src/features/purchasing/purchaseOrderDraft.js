export function suggestedOrderQuantity(defaultOrderQuantity, outstandingQuantity = 0) {
  const quantity = Number(defaultOrderQuantity);
  const outstanding = Number(outstandingQuantity);
  const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
  const safeOutstanding = Number.isFinite(outstanding) && outstanding > 0 ? Math.floor(outstanding) : 0;
  return Math.max(1, safeQuantity - safeOutstanding);
}

export function findDraftProduct(products, suppliers, batch, openOrders = []) {
  const product = products.find((item) => item.id === batch?.productId && item.active);
  if (!product) return null;
  const preferredSupplier = suppliers.find((item) => item.id === product.preferredSupplierId && item.active);
  const outstandingQuantity = openOrders
    .filter((order) => order.productId === product.id && Number(order.remainingQuantity) > 0)
    .reduce((total, order) => total + Number(order.remainingQuantity), 0);
  const defaultQuantity = suggestedOrderQuantity(product.defaultOrderQuantity ?? product.reorderPoint);
  return {
    productId: product.id,
    supplierId: preferredSupplier?.id ?? "",
    quantity: suggestedOrderQuantity(defaultQuantity, outstandingQuantity),
    defaultQuantity,
    outstandingQuantity,
    unit: product.unit || "units",
  };
}
