import { useRef, useState } from "react";
import { recordSupplierReturn } from "./inventoryApi.js";

export default function SupplierReturnForm({ batch, disabled, onBusyChange, onSuccess, onReload }) {
  const [opened, setOpened] = useState(false);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const inFlight = useRef(false);
  const stale = error?.code === "VERSION_CONFLICT";

  function review(event) {
    event.preventDefault();
    const amount = Number(quantity);
    if (quantity === "" || !Number.isInteger(amount) || amount < 1 || amount > batch.availableQuantity || !reason.trim()) return;
    setError(null);
    setAttempt({ key: crypto.randomUUID(), payload: { quantity: amount, reason: reason.trim(), version: batch.version } });
    onBusyChange(true);
  }

  async function confirm() {
    if (inFlight.current || !attempt || stale) return;
    inFlight.current = true; setSubmitting(true); setError(null);
    try {
      const result = await recordSupplierReturn(batch.id, attempt.payload, attempt.key);
      if (!result?.id || result.quantity !== attempt.payload.quantity) {
        throw Object.assign(new Error("The return response was incomplete. Retry the same return."), { code: "INVALID_RESPONSE" });
      }
      setAttempt(null); setOpened(false); setUncertain(false); setQuantity(""); setReason(""); onBusyChange(false); onSuccess(result);
    } catch (failure) {
      const unknown = !failure.status || failure.status >= 500;
      setUncertain(unknown); setError(failure); onBusyChange(unknown);
    } finally { inFlight.current = false; setSubmitting(false); }
  }

  return <section className="batch-control" aria-label="Supplier return">
    <div className="batch-control-heading"><div><h3>Return to supplier</h3>
      <p>Send physical stock back and keep the original delivery record unchanged.</p></div>
      {!opened && <button type="button" className="button secondary" disabled={disabled || batch.availableQuantity === 0}
        onClick={() => setOpened(true)}>Record supplier return</button>}
    </div>
    {opened && <>
      {error && <div className="error-notice" role="alert">{error.message}
        {error.fieldErrors?.map(field => <p key={field.field}>{field.message}</p>)}
        {uncertain && <p>The outcome is unconfirmed. Retry this same return before leaving.</p>}
        {stale && <button type="button" className="text-button" disabled={submitting}
          onClick={() => { setAttempt(null); setError(null); onBusyChange(false); onReload(); }}>Reload batch and return again</button>}
      </div>}
      {!attempt ? <form onSubmit={review}>
        <p>Available physical stock: <strong>{batch.availableQuantity} {batch.unit}</strong></p>
        <label htmlFor="return-quantity">Quantity sent back ({batch.unit})</label>
        <input id="return-quantity" type="number" required min="1" max={batch.availableQuantity} step="1"
          value={quantity} disabled={disabled} onChange={event => setQuantity(event.target.value)} />
        <label htmlFor="supplier-return-reason">Reason for return</label>
        <textarea id="supplier-return-reason" required maxLength={500} rows={3} value={reason}
          disabled={disabled} onChange={event => setReason(event.target.value)}
          placeholder="e.g. Supplier recall or damaged cartons" />
        <p className="field-help">This reduces physical stock. The original receipt and delivery history stay unchanged.</p>
        <div className="form-actions"><button type="button" className="button secondary" onClick={() => setOpened(false)}>Cancel</button>
          <button className="button primary" disabled={disabled || !reason.trim() || quantity === ""}>Review supplier return</button></div>
      </form> : <>
        <dl className="detail-list"><div><dt>Supplier</dt><dd>{batch.supplierName}</dd></div>
          <div><dt>Quantity to return</dt><dd>{attempt.payload.quantity} {batch.unit}</dd></div>
          <div><dt>Reason</dt><dd>{attempt.payload.reason}</dd></div></dl>
        <p>The return will reduce this batch's physical stock. Its receipt and purchase-order delivery record will remain unchanged.</p>
        <div className="form-actions"><button type="button" className="button secondary" disabled={submitting || uncertain || stale}
          onClick={() => { setAttempt(null); setError(null); onBusyChange(false); }}>Back to return</button>
          <button type="button" className="button primary" disabled={submitting || stale || (!!error && !uncertain)} onClick={confirm}>
            {submitting ? "Saving…" : uncertain ? "Retry same return" : "Confirm supplier return"}
          </button></div>
      </>}
    </>}
  </section>;
}
