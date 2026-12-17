import { useEffect, useRef, useState } from "react";
import { CircleCheck, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import FormField from "../../shared/components/FormField.jsx";
import { formatCurrency } from "../../shared/formatters/currency.js";
import { formatBusinessDate } from "../inventory/formatters.js";
import { getReceivingContext, loadCatalogOptions } from "../inventory/inventoryApi.js";
import { recordWaste } from "./wasteApi.js";
import { wasteReasonLabels } from "./wasteFormatters.js";
import WasteConfirmation from "./WasteConfirmation.jsx";
import WasteSummary from "./WasteSummary.jsx";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';

const emptyDraft = { productId: "", batchId: "", quantity: "", reason: "", note: "" };

export default function WasteForm({
  products,
  context,
  onRecorded,
  onPendingChange,
  onViewWaste,
  onViewBatch,
}) {
  const [draft, setDraft] = useState(emptyDraft);
  const [batchCatalog, setBatchCatalog] = useState(null);
  const [batchError, setBatchError] = useState(null);
  const [batchRevision, setBatchRevision] = useState(0);
  const [attempt, setAttempt] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null);
  const [savedWaste, setSavedWaste] = useState(null);
  const requestInProgress = useRef(false);

  const { productId, batchId, quantity, reason, note } = draft;
  const pending = submitting || uncertain;
  const batches = batchCatalog?.batches ?? [];
  const batch = batches.find((option) => option.id === batchId);
  const selectedProduct = products.find(option => option.id === productId);
  const expired = batch && batch.expiresOn <= batchCatalog.context.businessDate;
  const maxQuantity = batch ? Math.min(batch.availableQuantity, 1000000) : 1000000;

  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);

  useEffect(() => () => onPendingChange(false), [onPendingChange]);

  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();
    Promise.all([
      loadCatalogOptions("batches", controller.signal, { productId, includeEmpty: false }),
      getReceivingContext(controller.signal),
    ])
      .then(([options, store]) => {
        if (controller.signal.aborted) return;
        setBatchCatalog({ batches: options, context: store });
        setDraft((previous) => {
          if (!previous.batchId) return previous;
          const selectedBatch = options.find((option) => option.id === previous.batchId);
          if (!selectedBatch) return { ...previous, batchId: "", reason: "" };
          if (previous.reason === "EXPIRED" && selectedBatch.expiresOn > store.businessDate) {
            return { ...previous, reason: "" };
          }
          return previous;
        });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setBatchError(failure);
      });
    return () => controller.abort();
  }, [productId, batchRevision]);

  function refreshBatches() {
    setBatchCatalog(null);
    setBatchError(null);
    setBatchRevision((value) => value + 1);
  }

  function changeProduct(event) {
    setDraft({ ...emptyDraft, productId: event.target.value });
    setBatchCatalog(null);
    setBatchError(null);
    setError(null);
  }

  function changeField(event) {
    const { name, value } = event.target;
    setDraft((previous) => ({ ...previous, [name]: value }));
    setError(null);
  }

  function reviewDisposal(event) {
    event.preventDefault();
    const disposedQuantity = Number(quantity);
    if (!batch || !Number.isInteger(disposedQuantity) || disposedQuantity < 1 || disposedQuantity > maxQuantity) {
      setError({ message: "Enter a whole quantity within the batch's available physical stock." });
      return;
    }
    if (!reason || (reason === "EXPIRED" && !expired)) {
      setError({ message: "Choose a reason that applies to this batch." });
      return;
    }
    if (reason === "OTHER" && !note.trim()) {
      setError({ message: "Enter a note explaining the disposal when the reason is Other." });
      return;
    }
    setError(null);
    setSavedWaste(null);
    setAttempt({
      key: crypto.randomUUID(),
      payload: { batchId: batch.id, quantity: disposedQuantity, reason, note: note.trim() || null },
      batch,
      actorLabel: batchCatalog.context.actorLabel,
    });
    setReviewOpen(true);
  }

  function closeReview() {
    setReviewOpen(false);
    if (!uncertain) setAttempt(null);
  }

  async function confirmDisposal() {
    if (requestInProgress.current || !attempt) return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const waste = await recordWaste(attempt.payload, attempt.key);
      if (!waste?.id) throw new Error("The server did not return a disposal record.");
      setSavedWaste(waste);
      setDraft(emptyDraft);
      setBatchCatalog(null);
      setAttempt(null);
      setReviewOpen(false);
      setUncertain(false);
      onRecorded();
    } catch (failure) {
      setError(failure);
      const unconfirmed = !failure.status || failure.status >= 500;
      setUncertain(unconfirmed);
      if (!unconfirmed) refreshBatches();
    } finally {
      setSubmitting(false);
      requestInProgress.current = false;
    }
  }

  return (
    <section className="catalog-panel" aria-labelledby="waste-entry-heading">
      <div className="panel-heading">
        <div className="panel-title">
          <Trash2 size={19} />
          <h2 id="waste-entry-heading">Record a disposal</h2>
        </div>
        <span className="store-timezone">{context.timezone}</span>
      </div>
      {savedWaste && (
        <div className="sale-success" role="status">
          <div className="sale-success-title">
            <CircleCheck size={20} />
            <strong>Disposal recorded successfully</strong>
          </div>
          <WasteSummary waste={savedWaste} timezone={context.timezone} />
          <div className="waste-result-actions">
            <button className="text-button" type="button" onClick={() => onViewWaste(savedWaste.id)}>
              View disposal details
            </button>
            <button className="text-button" type="button" onClick={() => onViewBatch(savedWaste.batchId)}>
              View batch ledger
            </button>
          </div>
        </div>
      )}
      {!products.length ? (
        <div className="table-state">
          <h3>No products in the catalog</h3>
          <p>Add a product and receive a batch before recording a disposal.</p>
        </div>
      ) : (
        <form className="sale-form" onSubmit={reviewDisposal}>
          {error && !reviewOpen && (
            <div className="error-notice" role="alert">
              <p>{error.message}</p>
              {uncertain && (
                <>
                  <p>Recover this submission before leaving Waste.</p>
                  <button className="button secondary" type="button" onClick={() => setReviewOpen(true)}>
                    Retry same disposal
                  </button>
                </>
              )}
            </div>
          )}
          <fieldset disabled={pending}>
            <div className="sale-fields">
              <div className="form-field">
                <label htmlFor="waste-product">Product</label>
                <select id="waste-product" required value={productId} onChange={changeProduct}>
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {product.sku}{product.active ? "" : " · Inactive"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="waste-batch">Batch</label>
                <select
                  id="waste-batch"
                  name="batchId"
                  required
                  disabled={!batches.length}
                  value={batch ? batchId : ""}
                  onChange={(event) => {
                    const nextBatchId = event.target.value;
                    setDraft((previous) => ({ ...previous, batchId: nextBatchId, reason: "" }));
                    setError(null);
                  }}
                >
                  <option value="">{productId ? "Choose a batch" : "Choose a product first"}</option>
                  {batches.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.batchCode} · {option.availableQuantity} {option.unit} · Expires {formatBusinessDate(option.expiresOn)}{option.status === "BLOCKED" ? " · Blocked" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {selectedProduct && <div className="fl-waste-product"><ProductImage name={selectedProduct.name} size={80} /><span><strong>{selectedProduct.name}</strong><small>{selectedProduct.sku} · {selectedProduct.unit}</small></span></div>}
            {productId && !batchCatalog && !batchError && (
              <p className="availability-loading" role="status">
                <LoaderCircle size={16} className="spin" /> Loading physical stock…
              </p>
            )}
            {batchError && (
              <div className="error-notice" role="alert">
                <p>{batchError.message}</p>
                <button className="text-button" type="button" onClick={refreshBatches}>Try again</button>
              </div>
            )}
            {batchCatalog && (
              <div className="sale-availability">
                {batch ? (
                  <>
                    <div><span>Physical stock</span><strong>{batch.availableQuantity} {batch.unit}</strong></div>
                    <div><span>Batch unit cost</span><strong>{formatCurrency(batch.unitCost)}</strong></div>
                    <div><span>{expired ? "Expiry reached" : "Expires"}</span><strong>{formatBusinessDate(batch.expiresOn)}</strong></div>
                  </>
                ) : (
                  <span>{batches.length ? "Choose the batch you disposed of." : "This product has no batches with physical stock."}</span>
                )}
                <button className="text-button" type="button" onClick={refreshBatches}>
                  <RefreshCw size={14} /> Refresh batches
                </button>
              </div>
            )}
            <div className="sale-fields">
              <FormField
                label={batch ? "Quantity (" + batch.unit + ")" : "Quantity"}
                name="quantity"
                type="number"
                min="1"
                max={maxQuantity}
                step="1"
                required
                disabled={!batch}
                value={quantity}
                onChange={changeField}
              />
              <div className="form-field">
                <label htmlFor="waste-reason">Reason</label>
                <select id="waste-reason" name="reason" required disabled={!batch} value={reason} onChange={changeField}>
                  <option value="">Choose a reason</option>
                  {Object.entries(wasteReasonLabels).map(([value, label]) => (
                    <option key={value} value={value} disabled={value === "EXPIRED" && !expired}>{label}</option>
                  ))}
                </select>
                {batch && !expired && <p className="field-help">Expired is available from the batch’s expiry date.</p>}
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="waste-note">
                Note
                <span className="optional">{reason === "OTHER" ? "Required for Other" : "Optional"}</span>
              </label>
              <textarea
                className="waste-note"
                id="waste-note"
                name="note"
                rows={3}
                maxLength={500}
                required={reason === "OTHER"}
                disabled={!batch}
                value={note}
                onChange={changeField}
              />
            </div>
          </fieldset>
          <div className="receiving-footer">
            <p>Use this form after the stock has been physically removed.</p>
            <button className="button primary" disabled={pending || !batch || !quantity || !reason}>
              Review disposal
            </button>
          </div>
        </form>
      )}
      {reviewOpen && attempt && (
        <WasteConfirmation
          attempt={attempt}
          error={error}
          submitting={submitting}
          uncertain={uncertain}
          onClose={closeReview}
          onConfirm={confirmDisposal}
        />
      )}
    </section>
  );
}
