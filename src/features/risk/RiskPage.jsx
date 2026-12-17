import { useEffect, useState } from "react";
import { ChartNoAxesCombined, LoaderCircle } from "lucide-react";
import { loadCatalogOptions } from "../inventory/inventoryApi.js";
import { getLatestAnalysis, listRiskBatches, runAnalysis } from "./riskApi.js";
import { formatAnalysisTime, riskBandLabels } from "./riskFormatters.js";
import RiskDetail from "./RiskDetail.jsx";
import RiskSnapshot from "./RiskSnapshot.jsx";
import RiskTable from "./RiskTable.jsx";
import AlertQueue from "./AlertQueue.jsx";
import "./risk.css";

export default function RiskPage({ onNavigate }) {
  const [products, setProducts] = useState(null);
  const [productError, setProductError] = useState(false);
  const [catalogReload, setCatalogReload] = useState(0);
  const [filters, setFilters] = useState({ productId: "", band: "", page: 0 });
  const [reload, setReload] = useState(0);
  const [review, setReview] = useState({ loading: true });
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setProductError(false);
    loadCatalogOptions("products", controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) setProducts(records);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProductError(true);
      });
    return () => controller.abort();
  }, [catalogReload]);

  useEffect(() => {
    const controller = new AbortController();
    setReview((previous) => ({ ...previous, loading: true, error: null }));

    async function loadSnapshot() {
      try {
        const data = await listRiskBatches({ ...filters, size: 10 }, controller.signal);
        if (controller.signal.aborted) return;
        const lastPage = Math.max(data.totalPages - 1, 0);
        if (filters.page > lastPage) {
          setFilters({ ...filters, page: lastPage });
          return;
        }
        setReview({ data, filters, loading: false });
      } catch (error) {
        if (controller.signal.aborted) return;
        // Run status can still be available when loading the batch rows fails.
        const latest = await getLatestAnalysis(controller.signal).catch(() => null);
        if (!controller.signal.aborted) {
          setReview((previous) => ({ ...previous, latest, error, loading: false }));
        }
      }
    }

    void loadSnapshot();
    return () => controller.abort();
  }, [filters, reload]);

  const metadata = review.latest ?? review.data?.metadata;
  const snapshotPage = review.filters === filters ? review.data : null;
  const loading = review.loading || (!snapshotPage && !review.error);
  const busy = running || loading;

  function reloadSnapshot() {
    setReview((previous) => ({ ...previous, loading: true, error: null }));
    setReload((value) => value + 1);
  }

  function refreshLatest() {
    setRunError(null);
    if (productError) setCatalogReload((value) => value + 1);
    reloadSnapshot();
  }

  async function startAnalysis() {
    if (busy) return;
    setRunning(true);
    setRunError(null);
    try {
      await runAnalysis();
    } catch (error) {
      setRunError(error);
    } finally {
      reloadSnapshot();
      setRunning(false);
    }
  }

  return (
    <div className="risk-page fl-risk-workspace">
      <header className="fl-module-intro"><span className="fl-eyebrow">EXPIRY & RISK</span><h1>See what needs attention first.</h1><p>Review expiring batches and the latest saved risk estimate before deciding what to do.</p></header>
      <RiskSnapshot
        metadata={metadata}
        loading={loading}
        running={running}
        runError={runError}
        onRefresh={refreshLatest}
        onRun={startAnalysis}
      />
      <section className="catalog-panel" aria-labelledby="risk-results-heading">
        <div className="panel-heading">
          <div className="panel-title"><h2 id="risk-results-heading">Batch risk estimates</h2></div>
        </div>
        <div className="sale-history-filters risk-filters">
          <label>
            Product
            <select
              value={filters.productId}
              onChange={(event) => setFilters({ ...filters, productId: event.target.value, page: 0 })}
              disabled={!products || running}
            >
              <option value="">All products</option>
              {products?.map((product) => (
                <option key={product.id} value={product.id}>{product.name} · {product.sku}</option>
              ))}
            </select>
          </label>
          <label>
            Risk band
            <select
              value={filters.band}
              onChange={(event) => setFilters({ ...filters, band: event.target.value, page: 0 })}
              disabled={running}
            >
              <option value="">All bands</option>
              {Object.entries(riskBandLabels).map(([band, label]) => (
                <option key={band} value={band}>{label}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="sale-history-note">
          Quantities are captured at analysis time. Estimated retail exposure uses selling prices.
        </p>
        {productError && (
          <p className="risk-page-message" role="status">Product filters are unavailable. Use Refresh latest to retry.</p>
        )}
        {review.error && (
          <p className="risk-page-message error-notice" role="alert">
            Couldn’t load batch estimates. {review.error.message}
            {snapshotPage?.items.length > 0 && (
              <> Showing previously loaded rows from {formatAnalysisTime(
                snapshotPage.metadata.lastSuccessfulRun.completedAt,
                snapshotPage.metadata.timezone,
              )}.</>
            )}
          </p>
        )}
        {snapshotPage?.items.length > 0 ? (
          <RiskTable
            snapshotPage={snapshotPage}
            busy={busy || Boolean(review.error)}
            onSelect={(batch) => setDetail({
              batch,
              run: snapshotPage.metadata.lastSuccessfulRun,
              timezone: snapshotPage.metadata.timezone,
            })}
            onPageChange={(page) => setFilters({ ...filters, page })}
          />
        ) : loading ? (
          <div className="table-state" role="status">
            <LoaderCircle size={24} className="spin" />
            <p>Loading batch estimates…</p>
          </div>
        ) : !review.error && (
          <div className="table-state">
            <ChartNoAxesCombined size={27} />
            {!metadata?.lastSuccessfulRun ? (
              <>
                <h3>No successful analysis yet</h3>
                <p>Run analysis to create the first snapshot of stock and recent demand.</p>
              </>
            ) : filters.band || filters.productId ? (
              <>
                <h3>No batches match these filters</h3>
                <p>Try a different product or risk band.</p>
              </>
            ) : (
              <>
                <h3>No positive-stock batches in this snapshot</h3>
                <p>Receive stock and run analysis to see new batches here.</p>
              </>
            )}
          </div>
        )}
      </section>
      <AlertQueue analysisRevision={reload} timezone={metadata?.timezone} onNavigate={onNavigate}
        hasAnalysis={Boolean(metadata?.lastSuccessfulRun)} />
      {detail && <RiskDetail {...detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
