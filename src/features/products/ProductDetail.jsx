import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { getProduct } from "./productApi.js";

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
              onClick={() => onDelete(state.product)}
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
