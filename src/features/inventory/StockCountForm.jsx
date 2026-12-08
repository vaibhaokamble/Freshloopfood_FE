import { useRef, useState } from "react";
import { recordStockCount } from "./inventoryApi.js";

export default function StockCountForm({ batch, disabled, onBusyChange, onSuccess, onReload }) {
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
    const count = Number(quantity);
    if (quantity === "" || !Number.isInteger(count) || count < 0 || count > 1000000 || !reason.trim()) return;
    setError(null);
    setAttempt({ key: crypto.randomUUID(), payload: { countedQuantity: count, reason: reason.trim(), version: batch.version } });
    onBusyChange(true);
  }

  async function confirm() {
    if (inFlight.current || !attempt || stale) return;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const result = await recordStockCount(batch.id, attempt.payload, attempt.key);
      setAttempt(null);
      setOpened(false);
      setUncertain(false);
      setQuantity("");
      setReason("");
      onBusyChange(false);
      onSuccess(result);
    } catch (failure) {
      const unknown = !failure.status || failure.status >= 500;
      setUncertain(unknown);
      setError(failure);
      onBusyChange(unknown);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return <section className="batch-control" aria-label="Stock-count reconciliation">
    <div className="batch-control-heading"><div><h3>Stock count</h3>
      <p>Count this batch on the shelf and correct its recorded balance.</p></div>
      {!opened && <button type="button" className="button secondary" disabled={disabled}
        onClick={() => setOpened(true)}>Record physical count</button>}
    </div>
    {opened && <>
      {error && <div className="error-notice" role="alert">{error.message}
        {error.fieldErrors?.map(field => <p key={field.field}>{field.message}</p>)}
        {uncertain && <p>The outcome is unconfirmed. Retry this same count before leaving.</p>}
        {stale && <button type="button" className="text-button" disabled={submitting}
          onClick={() => { setAttempt(null); setError(null); onBusyChange(false); onReload(); }}>Reload batch and count again</button>}
      </div>}
      {!attempt ? <form onSubmit={review}>
        <p>Recorded balance: <strong>{batch.availableQuantity} {batch.unit}</strong></p>
        <label htmlFor="counted-quantity">Quantity physically counted ({batch.unit})</label>
        <input id="counted-quantity" type="number" required min="0" max="1000000" step="1"
          value={quantity} disabled={disabled} onChange={event => setQuantity(event.target.value)} />
        <label htmlFor="stock-count-reason">Reason for this count</label>
        <textarea id="stock-count-reason" required maxLength={500} rows={3} value={reason}
          disabled={disabled} onChange={event => setReason(event.target.value)}
          placeholder="e.g. Shelf count found 10 fewer packets than recorded" />
        <p className="field-help">Enter zero if the batch is empty. Record known disposal in Waste instead.</p>
        <div className="form-actions">
          <button type="button" className="button secondary" onClick={() => setOpened(false)}>Cancel</button>
          <button className="button primary" disabled={disabled || !reason.trim() || quantity === ""}>Review stock count</button>
        </div>
      </form> : <>
        <dl className="detail-list">
          <div><dt>Recorded balance</dt><dd>{batch.availableQuantity} {batch.unit}</dd></div>
          <div><dt>Counted balance</dt><dd>{attempt.payload.countedQuantity} {batch.unit}</dd></div>
          <div><dt>Adjustment</dt><dd>{attempt.payload.countedQuantity - batch.availableQuantity > 0 ? "+" : ""}{attempt.payload.countedQuantity - batch.availableQuantity} {batch.unit}</dd></div>
          <div><dt>Reason</dt><dd>{attempt.payload.reason}</dd></div>
        </dl>
        <p>This count changes physical stock only. Original receipts, sales, expiry and batch status are preserved.</p>
        <div className="form-actions">
          <button type="button" className="button secondary" disabled={submitting || uncertain || stale}
            onClick={() => { setAttempt(null); setError(null); onBusyChange(false); }}>Back to count</button>
          <button type="button" className="button primary" disabled={submitting || stale || (!!error && !uncertain)} onClick={confirm}>
            {submitting ? "Saving…" : uncertain ? "Retry same count" : "Confirm stock count"}
          </button>
        </div>
      </>}
    </>}
  </section>;
}
