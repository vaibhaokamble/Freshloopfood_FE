import { useEffect, useState } from "react";
import { BellRing, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { formatBusinessDate } from "../inventory/formatters.js";
import { listAlerts } from "./alertApi.js";
import AlertDetail, { alertTypeLabels } from "./AlertDetail.jsx";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';

export default function AlertQueue({ analysisRevision, timezone, hasAnalysis, onNavigate }) {
  const [filters, setFilters] = useState({ type: "", status: "", includeClosed: false, page: 0 });
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    listAlerts({ ...filters, size: 8 }, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        if (filters.page > 0 && filters.page >= page.totalPages) {
          setFilters((current) => ({ ...current, page: Math.max(0, page.totalPages - 1) }));
          return;
        }
        setResult(page);
        setLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setError(cause.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [filters, revision, analysisRevision]);

  const rows = result?.items ?? [];
  const openCount = rows.filter((alert) => alert.status !== "RESOLVED").length;
  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value, page: 0 }));
  }

  return (
    <section className="catalog-panel alert-queue" aria-labelledby="alerts-heading">
      <div className="panel-heading alert-queue-heading">
        <div className="panel-title">
          <span className="alert-queue-icon"><BellRing size={18} /></span>
          <div><span className="eyebrow">MANAGER REVIEW</span><h2 id="alerts-heading">Alert queue</h2></div>
        </div>
        <button type="button" className="button secondary" onClick={() => setRevision((value) => value + 1)}>
          <RefreshCw size={15} /> Refresh alerts
        </button>
      </div>
      <div className="alert-queue-intro">
        <p>Conditions come from the latest successful analysis. Reviewing one records a decision and leaves stock unchanged.</p>
        {result && <span>{result.totalElements} {filters.includeClosed ? "recorded" : "active"} · {openCount} awaiting review on this page</span>}
      </div>
      <div className="sale-history-filters alert-filters">
        <label>Alert type
          <select value={filters.type} onChange={(event) => changeFilter("type", event.target.value)}>
            <option value="">All types</option>
            {Object.entries(alertTypeLabels).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </select>
        </label>
        <label>Review state
          <select value={filters.status} onChange={(event) => changeFilter("status", event.target.value)}>
            <option value="">All states</option>
            <option value="OPEN">Open</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </label>
        <label className="alert-closed-filter">
          <input type="checkbox" checked={filters.includeClosed}
            onChange={(event) => changeFilter("includeClosed", event.target.checked)} />
          Include past episodes
        </label>
      </div>
      {error && <p className="risk-page-message error-notice" role="alert">Couldn’t load alerts. {error}</p>}
      {loading ? <div className="table-state" role="status"><p>Loading alerts…</p></div> : rows.length === 0 ? (
        <div className="table-state">
          <BellRing size={25} />
          <h3>{hasAnalysis ? "No alerts match this view" : "Run analysis to see alerts"}</h3>
          <p>{hasAnalysis ? "Try another type or state, or include past episodes." : "Alert episodes open when an analyzed batch meets a review condition."}</p>
        </div>
      ) : (
        <div className="alert-list">
          {rows.map((alert) => (
            <article className="alert-card" key={alert.id}>
              <div className="alert-card-leading">
                <span className="alert-type">{alertTypeLabels[alert.type]}</span>
                <div className="fl-risk-product"><ProductImage name={alert.productName} size={48} /><h3>{alert.productName}</h3></div>
                <p>Batch {alert.batchCode} · {alert.sku}</p>
              </div>
              <div className="alert-card-meta">
                <span>Expiry <strong>{formatBusinessDate(alert.expiresOn)}</strong></span>
                <span>Episode <strong>{alert.episode}</strong></span>
                {!alert.conditionActive && <span>Condition cleared</span>}
              </div>
              <span className="alert-pill" data-status={alert.status}>{alert.status.toLowerCase()}</span>
              <button type="button" className="row-action" onClick={() => setSelected(alert)}
                aria-label={`Review ${alertTypeLabels[alert.type]} for ${alert.productName}, batch ${alert.batchCode}`}>
                Review
              </button>
            </article>
          ))}
        </div>
      )}
      {result?.totalPages > 1 && (
        <footer className="table-footer">
          <span>{result.totalElements} alerts</span>
          <div className="pagination" aria-label="Alert pagination">
            <button type="button" className="icon-button" aria-label="Previous alert page"
              disabled={filters.page === 0 || loading}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}><ChevronLeft size={17} /></button>
            <span>Page {filters.page + 1} of {result.totalPages}</span>
            <button type="button" className="icon-button" aria-label="Next alert page"
              disabled={filters.page + 1 >= result.totalPages || loading}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}><ChevronRight size={17} /></button>
          </div>
        </footer>
      )}
      {selected && <AlertDetail initialAlert={selected} timezone={timezone ?? "Asia/Kolkata"} onNavigate={onNavigate}
        onClose={() => setSelected(null)} onReviewed={() => setRevision((value) => value + 1)} />}
    </section>
  );
}
