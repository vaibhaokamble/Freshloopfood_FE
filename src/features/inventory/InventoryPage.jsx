import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck, Boxes, CircleAlert, PackageX } from "lucide-react";
import { loadCatalogOptions } from "./inventoryApi.js";
import { listRecords } from '../../shared/api/httpClient.js';
import BatchList from "./BatchList.jsx";
import BatchDetail from "./BatchDetail.jsx";
import './inventoryWorkspace.css';

export default function InventoryPage({ canManage = true }) {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setOverviewError('');
    Promise.all([
      listRecords('batches', { page: 0, size: 1, includeEmpty: false }, controller.signal),
      listRecords('batches', { page: 0, size: 1, includeEmpty: false, status: 'BLOCKED' }, controller.signal),
      listRecords('batches', { page: 0, size: 1, includeEmpty: true }, controller.signal),
    ]).then(([stocked, blocked, all]) => {
      if (!controller.signal.aborted) setOverview({ stocked: stocked.totalElements, blocked: blocked.totalElements, empty: all.totalElements - stocked.totalElements });
    }).catch(failure => { if (!controller.signal.aborted) setOverviewError(failure.message); });
    return () => controller.abort();
  }, [revision, reloadCount]);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    loadCatalogOptions("products", controller.signal)
      .then(setProducts)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [reloadCount]);
  if (error)
    return (
      <div className="catalog-panel table-state" role="alert">
        <h3>Inventory is unavailable</h3>
        <p>{error.message}</p>
        <button
          className="button secondary"
          onClick={() => setReloadCount((value) => value + 1)}
        >
          Try again
        </button>
      </div>
    );
  if (!products)
    return (
      <div className="catalog-panel table-state" role="status">
        <LoaderCircle className="spin" size={25} />
        <h3>Loading inventory</h3>
        <p>Preparing your products and received batches.</p>
      </div>
    );
  return (
    <div className="inventory-page">
      <div className="fl-inventory-intro"><span className="fl-eyebrow">STOCK CONTROL</span><h1>Know what’s on your shelves.</h1><p>Find a product, check each batch, and review what needs attention.</p></div>
      {overview ? <div className="fl-inventory-overview" aria-label="Batch overview"><div><Boxes size={20} /><span><strong>{overview.stocked}</strong><small>Batches with stock</small></span></div><div><CircleAlert size={20} /><span><strong>{overview.blocked}</strong><small>Blocked batches with stock</small></span></div><div><PackageX size={20} /><span><strong>{overview.empty}</strong><small>Empty batches in history</small></span></div></div> : overviewError ? <p className="fl-inventory-overview-error" role="alert">Batch overview unavailable. {overviewError}</p> : <p className="fl-inventory-overview-error" role="status">Loading batch overview…</p>}
      <div className="inventory-explainer">
        <ShieldCheck size={24} />
        <div>
          <strong>Physical stock and eligibility, side by side.</strong>
          <p>
            {canManage
              ? "Open a batch to record a physical count, inspect stock history or review availability. Blocked and expired stock remains visible."
              : "A blocked or expired batch stays visible. Open a batch to check its physical stock and sale eligibility."}
          </p>
        </div>
      </div>
      <BatchList
        products={products}
        revision={revision}
        onViewBatch={setSelectedBatchId}
        title="Stock by batch"
      />
      {selectedBatchId && (
        <BatchDetail
          parentLabel="Inventory"
          batchId={selectedBatchId}
          canManage={canManage}
          onClose={() => setSelectedBatchId(null)}
          onChanged={() => setRevision((value) => value + 1)}
        />
      )}
    </div>
  );
}
