import { useEffect, useState } from "react";
import { ArrowUpRight, CircleAlert, RefreshCw } from "lucide-react";
import { formatBusinessDate } from "../inventory/formatters.js";
import { formatAnalysisTime } from "../risk/riskFormatters.js";
import { getDashboard } from "./dashboardApi.js";
import { listAlerts } from "../risk/alertApi.js";
import { listRecords } from "../../shared/api/httpClient.js";
import "./dashboard.css";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
function formatMoney(value) { return value == null ? "Unavailable" : money.format(Number(value)); }

export default function DashboardPage({ onNavigate }) {
  const [dashboard, setDashboard] = useState(null);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [appliedDates, setAppliedDates] = useState({ from: "", to: "" });
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reorderItems, setReorderItems] = useState([]);
  const [reorderError, setReorderError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getDashboard(appliedDates, controller.signal)
      .then((result) => { if (!controller.signal.aborted) { setDashboard(result); setLoading(false); } })
      .catch((cause) => { if (!controller.signal.aborted) { setError(cause.message); setLoading(false); } });
    return () => controller.abort();
  }, [appliedDates, revision]);

  useEffect(() => {
    const controller = new AbortController();
    setReorderError("");
    Promise.all([
      listAlerts({ type: "LOW_STOCK", status: "OPEN", includeClosed: false, page: 0, size: 20 }, controller.signal),
      listRecords("purchase-orders", { openOnly: true, page: 0, size: 100 }, controller.signal),
      listRecords("risk", { page: 0, size: 100 }, controller.signal),
    ]).then(([alerts, orders, risk]) => {
      if (controller.signal.aborted) return;
      const outstanding = new Map();
      orders.items.forEach((order) => outstanding.set(order.productId, (outstanding.get(order.productId) || 0) + Number(order.remainingQuantity || 0)));
      const productIds = new Map(risk.items.map((item) => [item.productName, item.productId]));
      const seen = new Set();
      setReorderItems(alerts.items.filter((alert) => {
        if (seen.has(alert.productName)) return false;
        seen.add(alert.productName);
        return true;
      }).slice(0, 5).map((alert) => ({ ...alert, outstanding: outstanding.get(productIds.get(alert.productName)) || 0 })));
    }).catch((cause) => {
      if (!controller.signal.aborted) setReorderError(cause.message);
    });
    return () => controller.abort();
  }, [revision]);

  const analysis = dashboard?.lastAnalysis;
  const run = analysis?.lastSuccessfulRun;
  const stale = dashboard?.exposureFreshness === "STALE";
  const nearExpiryShare = dashboard?.saleableBatches
    ? Math.round((dashboard.nearExpiryBatches / dashboard.saleableBatches) * 100)
    : 0;

  return (
    <div className="dashboard-page">
      <header className="dashboard-intro">
        <div>
          <span className="dashboard-overline">Store overview</span>
          <p>Business date · {dashboard ? formatBusinessDate(dashboard.businessDate) : "Today"}</p>
        </div>
        <div className="dashboard-intro-actions">
          <span>{dashboard?.timezone ?? "Local time"}</span>
          <button type="button" className="button secondary" onClick={() => setRevision((value) => value + 1)} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </header>
      {error && <div className="error-notice" role="alert">Couldn’t load the dashboard. {error}</div>}
      {loading && !dashboard && <div className="table-state" role="status">Loading store metrics…</div>}
      {dashboard && (
        <>
          <section className="dashboard-stock" aria-label="Current stock and alerts">
            <div className="dashboard-attention">
              <div className="dashboard-attention-heading"><span>Near-expiry stock</span><span>Current</span></div>
              <div className="dashboard-attention-count"><strong>{dashboard.nearExpiryBatches}</strong><div><span>{dashboard.nearExpiryBatches === 1 ? "batch" : "batches"}</span><b>need review</b></div></div>
              <div className="dashboard-shelf-life" role="img" aria-label={`${dashboard.nearExpiryBatches} of ${dashboard.saleableBatches} saleable batches are near expiry`}>
                <span style={{ width: `${nearExpiryShare}%` }} />
              </div>
              <div className="dashboard-shelf-life-label"><span>Near expiry</span><span>{dashboard.nearExpiryBatches} of {dashboard.saleableBatches} saleable batches</span></div>
              <p>Check dates before the next sale or stock movement.</p>
              <button type="button" onClick={() => onNavigate("inventory")}>Review inventory <ArrowUpRight size={16} /></button>
            </div>
            <div className="dashboard-stock-ledger">
              <div className="dashboard-ledger-heading">Stock at a glance <span>Current state</span></div>
              <button type="button" className="dashboard-ledger-row" onClick={() => onNavigate("risk")}><span>Unresolved alerts<small>Awaiting review</small></span><strong>{dashboard.unresolvedAlerts}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
              <button type="button" className="dashboard-ledger-row" onClick={() => onNavigate("inventory")}><span>Saleable batches<small>Eligible right now</small></span><strong>{dashboard.saleableBatches}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
              <button type="button" className="dashboard-ledger-row" onClick={() => onNavigate("products")}><span>Active products<small>Available in catalog</small></span><strong>{dashboard.activeProducts}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
              <button type="button" className="dashboard-ledger-row" onClick={() => onNavigate("purchase-orders")}><span>Open purchase orders<small>{dashboard.outstandingPurchaseOrderQuantity} units still expected</small></span><strong>{dashboard.openPurchaseOrders}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
              <button type="button" className="dashboard-ledger-row" onClick={() => onNavigate("purchase-orders")}><span>Partly received orders<small>Need another delivery</small></span><strong>{dashboard.partiallyReceivedPurchaseOrders}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
            </div>
          </section>
          <section className="dashboard-reorder" aria-labelledby="dashboard-reorder-heading">
            <div className="dashboard-section-heading"><div><span>Stock planning</span><h2 id="dashboard-reorder-heading">Reorder now</h2></div><p>Low-stock alerts matched with open orders</p></div>
            {reorderError && <p className="dashboard-status" role="alert">Couldn’t load reorder suggestions. {reorderError}</p>}
            {!reorderError && !reorderItems.length ? <p className="dashboard-reorder-empty">No open low-stock items need ordering right now.</p> : <div className="dashboard-reorder-list">
              {reorderItems.map((item) => <div className="dashboard-reorder-row" key={item.id}>
                <button type="button" className="dashboard-reorder-main" onClick={() => onNavigate("purchase-orders")}>
                  <span><strong>{item.productName}</strong><small>Batch {item.batchCode} · {item.quantity} {item.quantity === 1 ? "unit" : "units"} on hand</small></span>
                  <span className="dashboard-reorder-quantity"><strong>{item.outstanding}</strong><small>already ordered</small></span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
                <button type="button" className="button secondary dashboard-reorder-action" onClick={() => onNavigate("purchase-orders", { batchId: item.batchId })}>Create draft order</button>
              </div>)}
            </div>}
          </section>
          <div className="dashboard-lower">
            <section className="dashboard-recorded" aria-labelledby="dashboard-recorded-heading">
              <div className="dashboard-section-heading"><div><span>Transactions</span><h2 id="dashboard-recorded-heading">Recorded value</h2></div><p>Actual saved prices and costs</p></div>
              <div className="dashboard-value-ledger">
                <button type="button" onClick={() => onNavigate("sales")}><span>Today’s sales<small>Saved selling prices · {formatBusinessDate(dashboard.businessDate)}</small></span><strong>{formatMoney(dashboard.todaySalesValue)}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
                <button type="button" onClick={() => onNavigate("waste")}><span>Waste cost<small>Captured batch costs · {formatBusinessDate(dashboard.wasteDateFrom)}–{formatBusinessDate(dashboard.wasteDateTo)}</small></span><strong>{formatMoney(dashboard.wasteCostValue)}</strong><ArrowUpRight size={16} aria-hidden="true" /></button>
              </div>
              <form className="dashboard-dates" onSubmit={(event) => { event.preventDefault(); setAppliedDates(dates); }}>
                <label>Waste from<input type="date" value={dates.from} onChange={(event) => setDates({ ...dates, from: event.target.value })} /></label>
                <label>Waste to<input type="date" value={dates.to} onChange={(event) => setDates({ ...dates, to: event.target.value })} /></label>
                <button type="submit" className="button secondary" disabled={loading}>Apply dates</button>
                {(dates.from || dates.to) && <button type="button" className="text-button" onClick={() => { setDates({ from: "", to: "" }); setAppliedDates({ from: "", to: "" }); }}>Clear</button>}
              </form>
            </section>
            <section className="dashboard-forecast" aria-labelledby="dashboard-forecast-heading">
              <div className="dashboard-section-heading"><div><span>Latest analysis</span><h2 id="dashboard-forecast-heading">Retail value at risk</h2></div></div>
              <div className="dashboard-forecast-body">
                <strong>{formatMoney(dashboard.retailExposure)}</strong>
                <p>{run ? `Estimated from the snapshot saved ${formatAnalysisTime(run.completedAt, dashboard.timezone)}` : "Run analysis to calculate an estimate"}</p>
                {stale && <div className="dashboard-status"><CircleAlert size={16} /> Inputs or business date changed. This estimate is stale.</div>}
                {analysis?.analysisState === "FAILED" && <div className="dashboard-status"><CircleAlert size={16} /> Latest attempt failed; showing the last successful result.</div>}
                {dashboard.retailExposure == null && run && <div className="dashboard-status">No eligible batch has a calculated exposure in this snapshot.</div>}
                <button type="button" className="dashboard-report-link" onClick={() => onNavigate("risk")}>Open risk review <ArrowUpRight size={16} /></button>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
