import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { formatBusinessDate } from "../inventory/formatters.js";
import { getAlertHistory, listAlerts, reviewAlert } from "./alertApi.js";
import { formatAnalysisTime } from "./riskFormatters.js";

export const alertTypeLabels = {
  NEAR_EXPIRY: "Near expiry",
  DATE_INELIGIBLE: "Expiry reached",
  BLOCKED_STOCK: "Blocked stock",
  SURPLUS: "High forecast surplus",
  LOW_STOCK: "Low stock",
};

const eventLabels = {
  CONDITION_DETECTED: "Condition detected",
  MANUAL_ACKNOWLEDGMENT: "Acknowledged",
  MANUAL_RESOLUTION: "Resolved by review",
  CONDITION_CLEARED: "Condition cleared",
};

export default function AlertDetail({ initialAlert, timezone, onClose, onReviewed, onNavigate }) {
  const [alert, setAlert] = useState(initialAlert);
  const [history, setHistory] = useState(null);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getAlertHistory(alert.id, historyPage, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setHistory(result); })
      .catch((cause) => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [alert.id, historyPage, historyRevision]);

  async function reloadAlert() {
    const result = await listAlerts({ batchId: alert.batchId, type: alert.type, includeClosed: true, size: 100 });
    const latest = result.items.find((item) => item.id === alert.id);
    if (latest) setAlert(latest);
  }

  async function submitReview(status) {
    if (busy) return;
    if (status === "RESOLVED" && !note.trim()) {
      setError("Add a resolution note before closing this review.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const updated = await reviewAlert(alert.id, {
        status,
        version: alert.version,
        ...(status === "RESOLVED" ? { note: note.trim() } : {}),
      });
      setAlert(updated);
      setNote("");
      setHistoryPage(0);
      setHistoryRevision((value) => value + 1);
      onReviewed();
    } catch (cause) {
      setError(cause.code === "VERSION_CONFLICT" || cause.code === "INVALID_TRANSITION"
        ? "This review changed. Its latest state has been loaded; check it before trying again."
        : cause.message);
      if (cause.code === "VERSION_CONFLICT" || cause.code === "INVALID_TRANSITION") {
        await reloadAlert().catch(() => {});
        setHistoryRevision((value) => value + 1);
        onReviewed();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal eyebrow="ALERT REVIEW" title={alert.productName}
      description={`${alertTypeLabels[alert.type]} · Batch ${alert.batchCode} · Episode ${alert.episode}`}
      onClose={onClose} busy={busy}>
      <div className="alert-detail-status">
        <span className="alert-pill" data-status={alert.status}>{alert.status.toLowerCase()}</span>
        <span>{alert.conditionActive ? "Condition is still present" : "Condition has cleared"}</span>
      </div>
      <dl className="detail-list risk-detail-list">
        <div><dt>SKU</dt><dd>{alert.sku}</dd></div>
        <div><dt>Expiry</dt><dd>{formatBusinessDate(alert.expiresOn)}</dd></div>
        <div><dt>Physical stock at last analysis</dt><dd>{alert.quantity}</dd></div>
        <div><dt>Last detected</dt><dd>{formatAnalysisTime(alert.lastSeenAt, timezone)}</dd></div>
        {alert.resolutionNote && <div><dt>Resolution note</dt><dd>{alert.resolutionNote}</dd></div>}
      </dl>
      {error && <p className="error-notice" role="alert">{error}</p>}
      {alert.conditionActive && alert.status !== "RESOLVED" && (
        <section className="alert-review-actions" aria-label="Review actions">
          <p>Review records a decision. It does not change stock or selling price.</p>
          {alert.status === "OPEN" && (
            <button type="button" className="button secondary" disabled={busy}
              onClick={() => submitReview("ACKNOWLEDGED")}>Acknowledge</button>
          )}
          <label htmlFor="alert-resolution-note">Resolution note</label>
          <textarea id="alert-resolution-note" maxLength={500} value={note}
            onChange={(event) => setNote(event.target.value)} disabled={busy}
            placeholder="Describe the action or decision taken" />
          <button type="button" className="button primary" disabled={busy || !note.trim()}
            onClick={() => submitReview("RESOLVED")}>Resolve review</button>
        </section>
      )}
      {alert.type === "LOW_STOCK" && onNavigate && (
        <button type="button" className="button primary"
          onClick={() => onNavigate("purchase-orders", { batchId: alert.batchId })}>
          Open purchase orders
        </button>
      )}
      <section className="alert-history" aria-labelledby="alert-history-heading">
        <h3 id="alert-history-heading">Review history</h3>
        {!history ? <p>Loading history…</p> : history.items.length === 0 ? <p>No review events yet.</p> : (
          <ol>
            {history.items.map((event, index) => (
              <li key={`${event.createdAt}-${index}`}>
                <strong>{eventLabels[event.reasonCode] ?? event.reasonCode}</strong>
                <span>{formatAnalysisTime(event.createdAt, timezone)} · {event.actor}</span>
                {event.note && <p>{event.note}</p>}
              </li>
            ))}
          </ol>
        )}
        {history?.totalPages > 1 && (
          <div className="alert-history-pages">
            <button type="button" disabled={historyPage === 0} onClick={() => setHistoryPage(historyPage - 1)}>Previous</button>
            <span>Page {historyPage + 1} of {history.totalPages}</span>
            <button type="button" disabled={historyPage + 1 >= history.totalPages} onClick={() => setHistoryPage(historyPage + 1)}>Next</button>
          </div>
        )}
      </section>
    </Modal>
  );
}
