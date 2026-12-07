import { useEffect, useState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { loadCatalogOptions } from "./inventoryApi.js";
import BatchList from "./BatchList.jsx";
import BatchDetail from "./BatchDetail.jsx";

export default function InventoryPage({ canManage = true }) {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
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
      <div className="inventory-explainer">
        <ShieldCheck size={24} />
        <div>
          <strong>Physical stock and eligibility, side by side.</strong>
          <p>
            {canManage
              ? "A blocked or expired batch stays in your inventory. Open a batch to inspect its stock history or review availability with a reason."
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
          batchId={selectedBatchId}
          canManage={canManage}
          onClose={() => setSelectedBatchId(null)}
          onChanged={() => setRevision((value) => value + 1)}
        />
      )}
    </div>
  );
}
