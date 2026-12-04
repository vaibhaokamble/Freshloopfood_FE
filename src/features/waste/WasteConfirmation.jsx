import { LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import { formatCurrency } from "../../shared/formatters/currency.js";
import { wasteReasonLabels } from "./wasteFormatters.js";

export default function WasteConfirmation({
  attempt,
  error,
  submitting,
  uncertain,
  onClose,
  onConfirm,
}) {
  const { batch, payload, actorLabel } = attempt;

  return (
    <Modal
      eyebrow="WASTE"
      title="Confirm disposal"
      description="Confirm only after physically disposing of these units. This permanently records the disposal and deducts the quantity from this batch."
      busy={submitting}
      onClose={onClose}
    >
      {error && (
        <div className="error-notice" role="alert">
          <p>{error.message}</p>
          {uncertain && (
            <p>The result is unconfirmed. Retry the same submission to recover it without deducting stock twice.</p>
          )}
        </div>
      )}
      <dl className="detail-list waste-detail-list">
        <div><dt>Product</dt><dd>{batch.productName} · {batch.sku}</dd></div>
        <div><dt>Batch</dt><dd>{batch.batchCode}</dd></div>
        <div><dt>Quantity disposed</dt><dd>{payload.quantity} {batch.unit}</dd></div>
        <div><dt>Reason</dt><dd>{wasteReasonLabels[payload.reason]}</dd></div>
        {payload.note && <div><dt>Note</dt><dd>{payload.note}</dd></div>}
        <div><dt>Current unit cost</dt><dd>{formatCurrency(batch.unitCost)}</dd></div>
        <div>
          <dt>Estimated total cost</dt>
          <dd>{formatCurrency(Number(batch.unitCost) * payload.quantity)}</dd>
        </div>
        <div><dt>Recorded as</dt><dd>{actorLabel}</dd></div>
      </dl>
      <p className="sale-confirm-note">FreshLoop checks the stock balance and captures the batch cost when it saves the disposal.</p>
      <div className="form-actions">
        <button
          className="button secondary"
          type="button"
          disabled={submitting || uncertain}
          onClick={onClose}
        >
          Back to form
        </button>
        <button
          className="button primary"
          type="button"
          disabled={submitting || (!!error && !uncertain)}
          onClick={onConfirm}
        >
          {submitting && <LoaderCircle size={16} className="spin" />}
          {submitting ? "Recording…" : uncertain ? "Retry same disposal" : "Confirm disposal"}
        </button>
      </div>
    </Modal>
  );
}
