import { useRef, useState } from "react";
import { LoaderCircle, ShieldCheck, ShieldOff } from "lucide-react";
import { updateBatchStatus } from "./inventoryApi.js";

export default function BatchStatusForm({
  batch,
  onSuccess,
  onConflict,
  onReload,
  reloading,
  onSubmittingChange,
}) {
  const [opened, setOpened] = useState(false);
  const [reason, setReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const requestInProgress = useRef(false);
  const blocking = batch.status === "ACTIVE";
  const locked =
    error?.code === "VERSION_CONFLICT" ||
    error?.code === "NETWORK_ERROR" ||
    error?.code === "INVALID_RESPONSE" ||
    error?.status >= 500;
  const fieldError = error?.fieldErrors?.find(
    (field) => field.field === "reason",
  )?.message;
  async function confirmStatusChange() {
    if (requestInProgress.current || locked) return;
    requestInProgress.current = true;
    setSubmitting(true);
    onSubmittingChange(true);
    setError(null);
    try {
      const updatedBatch = await updateBatchStatus(batch.id, {
        status: blocking ? "BLOCKED" : "ACTIVE",
        reason: reason.trim(),
        version: batch.version,
      });
      onSuccess(updatedBatch);
    } catch (failure) {
      setError(failure);
      if (failure.code === "VERSION_CONFLICT") onConflict();
    } finally {
      setSubmitting(false);
      onSubmittingChange(false);
      requestInProgress.current = false;
    }
  }
  return (
    <section className="batch-control" aria-label="Batch availability review">
      <div className="batch-control-heading">
        <div>
          <h3>Availability review</h3>
          <p>Physical stock stays unchanged when you review a batch.</p>
        </div>
        {!opened && (
          <button
            type="button"
            className="button secondary"
            disabled={reloading}
            onClick={() => setOpened(true)}
          >
            {blocking ? <ShieldOff size={16} /> : <ShieldCheck size={16} />}{" "}
            {blocking ? "Block batch" : "Unblock batch"}
          </button>
        )}
      </div>
      {opened && (
        <>
          <p className="review-effect">
            {blocking
              ? "Blocking excludes this batch from future sales. "
              : "Unblocking allows the batch to be considered for future sales. Expiry, product activity and quantity still determine eligibility. "}
            {batch.availableQuantity} {batch.unit} remain in physical stock.
          </p>
          {error && (
            <div className="error-notice" role="alert">
              {error.message}
              {locked && (
                <>
                  <p>
                    Reload the latest batch and review it before submitting
                    another change.
                  </p>
                  <button
                    type="button"
                    className="text-button"
                    disabled={reloading}
                    onClick={onReload}
                  >
                    {reloading ? "Reloading…" : "Reload latest batch"}
                  </button>
                </>
              )}
            </div>
          )}
          {!reviewing ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!reason.trim()) return;
                setError(null);
                setReviewing(true);
              }}
            >
              <label htmlFor="batch-review-reason">Review reason</label>
              <textarea
                id="batch-review-reason"
                required
                maxLength={500}
                rows={3}
                value={reason}
                disabled={locked || reloading}
                aria-invalid={!!fieldError}
                aria-describedby={
                  fieldError
                    ? "batch-review-reason-error"
                    : "batch-review-reason-help"
                }
                onChange={(event) => setReason(event.target.value)}
                placeholder={
                  blocking
                    ? "e.g. Packaging needs inspection"
                    : "e.g. Inspection completed and packaging is intact"
                }
              />
              <p className="field-help" id="batch-review-reason-help">
                Required. Up to 500 characters. Saved with this review.
              </p>
              {fieldError && (
                <p className="field-error" id="batch-review-reason-error">
                  {fieldError}
                </p>
              )}
              <div className="form-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setOpened(false);
                    setReason("");
                    setError(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="button primary"
                  disabled={!reason.trim() || locked || reloading}
                >
                  Review change
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="review-summary">
                <strong>
                  {blocking ? "Block" : "Unblock"} {batch.batchCode}
                </strong>
                <p>{reason.trim()}</p>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="button secondary"
                  disabled={submitting || locked || reloading}
                  onClick={() => setReviewing(false)}
                >
                  Back to reason
                </button>
                <button
                  type="button"
                  className="button primary"
                  disabled={submitting || locked || reloading}
                  onClick={confirmStatusChange}
                >
                  {submitting && <LoaderCircle className="spin" size={16} />}{" "}
                  {submitting
                    ? "Saving…"
                    : blocking
                      ? "Confirm block"
                      : "Confirm unblock"}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
