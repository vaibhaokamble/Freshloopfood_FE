import { useEffect, useRef, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { cancelPurchaseOrder } from "./purchaseOrderApi.js";

export default function CancelPurchaseOrderDialog({ order, reloading, reloadError, onClose, onCancelled, onReload, onPendingChange }) {
  const [reason, setReason] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const inFlight = useRef(false);
  const needsReload = ["VERSION_CONFLICT", "ORDER_CANCELLED", "ORDER_FULLY_RECEIVED"].includes(error?.code);
  const reasonError = error?.fieldErrors?.find(field => field.field === "reason")?.message;
  useEffect(() => { onPendingChange(submitting || uncertain); }, [submitting, uncertain, onPendingChange]);
  useEffect(() => () => onPendingChange(false), [onPendingChange]);

  async function confirm(event) {
    event.preventDefault();
    if (inFlight.current || needsReload || !reason.trim()) return;
    const intent = attempt || { key: crypto.randomUUID(), payload: { reason: reason.trim(), version: order.version } };
    setAttempt(intent); setError(null); setSubmitting(true); inFlight.current = true;
    onPendingChange(true);
    let result;
    try { result = await cancelPurchaseOrder(order.id, intent.payload, intent.key); }
    catch (failure) {
      setError(failure);
      setUncertain(!failure.status || failure.status >= 500 || failure.code === "INVALID_RESPONSE");
    } finally { inFlight.current = false; setSubmitting(false); }
    if (result) {
      setUncertain(false); onPendingChange(false); onCancelled(result);
    }
  }

  return <Modal eyebrow="PURCHASE ORDER" title={`Cancel remaining stock on ${order.reference}`}
    description="Close the unreceived part of this order. Received deliveries and physical stock stay unchanged."
    busy={submitting || uncertain || reloading} onClose={onClose}>
    <dl className="detail-list">
      <div><dt>Product</dt><dd>{order.productName} · {order.unit}</dd></div>
      <div><dt>Supplier</dt><dd>{order.supplierName}</dd></div>
      <div><dt>Ordered</dt><dd>{order.orderedQuantity} {order.unit}</dd></div>
      <div><dt>Already received</dt><dd>{order.receivedQuantity} {order.unit}</dd></div>
      <div><dt>Quantity to cancel</dt><dd><strong>{order.remainingQuantity} {order.unit}</strong></dd></div>
    </dl>
    <form className="purchase-order-cancel-form" onSubmit={confirm}>
      {error && <div className="error-notice" role="alert">
        <p>{error.message}</p>
        {uncertain && <p>The outcome is unconfirmed. Retry this same cancellation before leaving.</p>}
        {needsReload && <button type="button" className="text-button" disabled={submitting || reloading} onClick={onReload}>
          {reloading ? "Reloading order…" : "Reload order and review"}
        </button>}
      </div>}
      {reloadError && <div className="error-notice" role="alert">{reloadError.message}</div>}
      <div className="form-field">
        <label htmlFor="cancellation-reason">Reason for cancellation</label>
        <textarea id="cancellation-reason" required maxLength={500} rows={4} value={reason}
          disabled={submitting || uncertain || needsReload} aria-invalid={!!reasonError}
          aria-describedby={reasonError ? "cancellation-reason-error" : undefined}
          placeholder="e.g. Supplier cannot deliver the remaining packets"
          onChange={event => { setReason(event.target.value); setAttempt(null); setError(null); }} />
        {reasonError && <p className="field-error" id="cancellation-reason-error">{reasonError}</p>}
      </div>
      <p className="field-help">Further deliveries cannot be received against a cancelled order.</p>
      <div className="form-actions">
        <button type="button" className="button secondary" disabled={submitting || uncertain || reloading} onClick={onClose}>
          {needsReload ? "Back to orders" : "Keep order open"}
        </button>
        <button className="button danger" disabled={submitting || needsReload || !reason.trim()}>
          {submitting ? "Cancelling…" : uncertain ? "Retry same cancellation" : "Confirm cancellation"}
        </button>
      </div>
    </form>
  </Modal>;
}
