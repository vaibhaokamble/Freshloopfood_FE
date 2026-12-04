import { useEffect, useRef, useState } from "react";
import {
  CircleCheck,
  LoaderCircle,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import FormField from "../../shared/components/FormField.jsx";
import Modal from "../../shared/components/Modal.jsx";
import { formatCurrency } from "../../shared/formatters/currency.js";
import { getSaleAvailability, recordSale } from "./salesApi.js";
import SaleSummary from "./SaleSummary.jsx";

export default function SaleForm({
  products,
  context,
  onRecorded,
  onPendingChange,
  onViewSale,
}) {
  const [productId, setProductId] = useState(""),
    [quantity, setQuantity] = useState("");
  const [availability, setAvailability] = useState(null),
    [availabilityError, setAvailabilityError] = useState(null),
    [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityRevision, setAvailabilityRevision] = useState(0);
  const [intent, setIntent] = useState(null),
    [reviewOpen, setReviewOpen] = useState(false),
    [submitting, setSubmitting] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null),
    [savedSale, setSavedSale] = useState(null);
  const requestInProgress = useRef(false);
  const activeProducts = products.filter((product) => product.active);
  const pending = submitting || uncertain;
  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);
  useEffect(() => () => onPendingChange(false), [onPendingChange]);
  useEffect(() => {
    const controller = new AbortController();
    setAvailability(null);
    setAvailabilityError(null);
    if (!productId) {
      setAvailabilityLoading(false);
      return () => controller.abort();
    }
    setAvailabilityLoading(true);
    getSaleAvailability(productId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setAvailability(value);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setAvailabilityError(failure);
      })
      .finally(() => {
        if (!controller.signal.aborted) setAvailabilityLoading(false);
      });
    return () => controller.abort();
  }, [productId, availabilityRevision]);
  function closeReview() {
    setReviewOpen(false);
    if (!uncertain) setIntent(null);
  }
  function reviewSale(event) {
    event.preventDefault();
    const requestedQuantity = Number(quantity);
    if (
      !availability ||
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > 1000000
    )
      return;
    if (requestedQuantity > availability.saleableQuantity) {
      setError({
        message:
          "The requested quantity is greater than the displayed eligible stock. Refresh availability or enter a smaller quantity.",
      });
      return;
    }
    setError(null);
    setSavedSale(null);
    setIntent({
      key: crypto.randomUUID(),
      payload: { productId, quantity: requestedQuantity },
      preview: availability,
    });
    setReviewOpen(true);
  }
  async function confirmSale() {
    if (requestInProgress.current || !intent) return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const sale = await recordSale(intent.payload, intent.key);
      setSavedSale(sale);
      setProductId("");
      setQuantity("");
      setIntent(null);
      setReviewOpen(false);
      setUncertain(false);
      onRecorded();
    } catch (failure) {
      setError(failure);
      const unconfirmed =
        !failure.status ||
        failure.status >= 500 ||
        failure.code === "INVALID_RESPONSE";
      setUncertain(unconfirmed);
      if (!unconfirmed) setAvailabilityRevision((value) => value + 1);
    } finally {
      setSubmitting(false);
      requestInProgress.current = false;
    }
  }
  return (
    <section
      className="catalog-panel sale-entry"
      aria-labelledby="sale-entry-heading"
    >
      <div className="panel-heading">
        <div className="panel-title">
          <ShoppingBag size={19} />
          <h2 id="sale-entry-heading">Record a sale</h2>
        </div>
        <span className="store-timezone">{context.timezone}</span>
      </div>
      {savedSale && (
        <div className="sale-success" role="status">
          <div className="sale-success-title">
            <CircleCheck size={20} />
            <strong>Sale recorded successfully</strong>
          </div>
          <SaleSummary sale={savedSale} />
          <button
            className="text-button"
            onClick={() => onViewSale(savedSale.id)}
          >
            View saved sale
          </button>
        </div>
      )}
      {!activeProducts.length ? (
        <div className="table-state">
          <h3>No active products</h3>
          <p>
            Create or activate a product, then receive stock before recording a
            sale.
          </p>
        </div>
      ) : (
        <form className="sale-form" onSubmit={reviewSale}>
          {error && !reviewOpen && (
            <div className="error-notice" role="alert">
              {error.message}
            </div>
          )}
          {uncertain && !reviewOpen && (
            <div className="error-notice">
              <p>
                This sale is unconfirmed. Keep its details and recover the same
                submission before leaving Sales.
              </p>
              <button
                className="button secondary"
                type="button"
                onClick={() => setReviewOpen(true)}
              >
                Retry same sale
              </button>
            </div>
          )}
          <fieldset disabled={pending}>
            <div className="sale-fields">
              <div className="form-field">
                <label htmlFor="sale-product">Product</label>
                <select
                  id="sale-product"
                  required
                  value={productId}
                  onChange={(event) => {
                    setProductId(event.target.value);
                    setError(null);
                    setIntent(null);
                  }}
                >
                  <option value="">Choose a product</option>
                  {activeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {product.sku}
                    </option>
                  ))}
                </select>
              </div>
              <FormField
                label={
                  availability
                    ? "Quantity (" + availability.unit + ")"
                    : "Quantity"
                }
                name="saleQuantity"
                type="number"
                min="1"
                max="1000000"
                step="1"
                required
                value={quantity}
                placeholder="Whole units"
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setError(null);
                  setIntent(null);
                }}
              />
            </div>
            {availabilityLoading ? (
              <p className="availability-loading" role="status">
                <LoaderCircle size={16} className="spin" />
                Checking current availability…
              </p>
            ) : availabilityError ? (
              <div className="error-notice" role="alert">
                {availabilityError.message}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setAvailabilityRevision((value) => value + 1)}
                >
                  Try again
                </button>
              </div>
            ) : availability ? (
              <div className="sale-availability">
                <div>
                  <span>Eligible stock now</span>
                  <strong>
                    {availability.saleableQuantity} {availability.unit}
                  </strong>
                </div>
                <div>
                  <span>Current unit price</span>
                  <strong>{formatCurrency(availability.unitPrice)}</strong>
                </div>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setAvailabilityRevision((value) => value + 1)}
                >
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>
            ) : (
              <p className="field-help">
                Choose a product to see current eligible stock and price.
              </p>
            )}
          </fieldset>
          <div className="receiving-footer">
            <p>
              Earliest-expiring eligible batches are used first. Final price and
              allocation are confirmed when you save.
            </p>
            <button
              className="button primary"
              disabled={
                pending || availabilityLoading || !availability || !quantity
              }
            >
              Review sale
            </button>
          </div>
        </form>
      )}
      {reviewOpen && intent && (
        <Modal
          eyebrow="SALES"
          title="Confirm sale"
          description="This records the sale and deducts stock from eligible batches."
          busy={submitting}
          onClose={closeReview}
        >
          {error && (
            <div className="error-notice" role="alert">
              {error.message}
              {uncertain && (
                <p>
                  The outcome is unconfirmed. Retrying uses the same sale
                  details and cannot deduct stock twice.
                </p>
              )}
            </div>
          )}
          <dl className="detail-list">
            <div>
              <dt>Product</dt>
              <dd>{intent.preview.productName}</dd>
            </div>
            <div>
              <dt>Requested quantity</dt>
              <dd>
                {intent.payload.quantity} {intent.preview.unit}
              </dd>
            </div>
            <div>
              <dt>Current unit price</dt>
              <dd>{formatCurrency(intent.preview.unitPrice)}</dd>
            </div>
            <div>
              <dt>Estimated total</dt>
              <dd>
                {formatCurrency(
                  Number(intent.preview.unitPrice) * intent.payload.quantity,
                )}
              </dd>
            </div>
            <div>
              <dt>Recorded as</dt>
              <dd>{context.actorLabel}</dd>
            </div>
          </dl>
          <p className="sale-confirm-note">
            Availability and price can change. The server confirms the final
            price and earliest-expiry allocation when this sale is saved.
          </p>
          <div className="form-actions">
            <button
              className="button secondary"
              type="button"
              disabled={submitting || uncertain}
              onClick={closeReview}
            >
              Back to form
            </button>
            <button
              className="button primary"
              type="button"
              disabled={submitting}
              onClick={confirmSale}
            >
              {submitting && <LoaderCircle size={16} className="spin" />}
              {submitting
                ? "Recording…"
                : uncertain
                  ? "Retry same sale"
                  : "Confirm sale"}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
