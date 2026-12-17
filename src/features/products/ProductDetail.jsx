import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { getProduct } from "./productApi.js";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';

export default function ProductDetail({
  productId,
  onClose,
  onEdit,
  onDelete,
}) {
  const [state, setState] = useState({ product: null, error: null });
  useEffect(() => {
    const controller = new AbortController();
    getProduct(productId, controller.signal)
      .then((product) => setState({ product, error: null }))
      .catch((error) => {
        if (error.name !== "AbortError") setState({ product: null, error });
      });
    return () => controller.abort();
  }, [productId]);
  return (
    <Modal
      parentLabel="Products"
      title={state.product?.name || "Product details"}
      description="Saved product information from your catalog."
      onClose={onClose}
    >
      {state.error ? (
        <div className="error-notice" role="alert">
          {state.error.message}
        </div>
      ) : !state.product ? (
        <p role="status">Loading product…</p>
      ) : (
        <>
          <div className="fl-product-detail-identity"><ProductImage src={state.product.imageUrl} name={state.product.name} size={80} /><div><strong>{state.product.name}</strong><p>{state.product.sku} · {state.product.unit}</p></div></div>
          <dl className="detail-list">
            <div>
              <dt>SKU</dt>
              <dd>{state.product.sku}</dd>
            </div>
            <div>
              <dt>Selling price</dt>
              <dd>
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                }).format(state.product.sellingPrice)}
              </dd>
            </div>
            <div>
              <dt>Unit</dt>
              <dd>{state.product.unit}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{state.product.active ? "Active" : "Inactive"}</dd>
            </div>
            <div><dt>Reorder point</dt><dd>{state.product.reorderPoint} {state.product.unit}</dd></div>
            <div><dt>Default order quantity</dt><dd>{state.product.defaultOrderQuantity} {state.product.unit}</dd></div>
            <div>
              <dt>Created</dt>
              <dd>
                {new Date(state.product.createdAt).toLocaleString("en-IN")}
              </dd>
            </div>
          </dl>
          {onEdit && <div className="form-actions">
            <button
              className="button secondary danger-text"
              onClick={() => onDelete?.(state.product)}
              disabled={!onDelete}
            >
              Delete product
            </button>
            <button
              className="button primary"
              onClick={() => onEdit(state.product)}
            >
              Edit product
            </button>
          </div>}
        </>
      )}
    </Modal>
  );
}
