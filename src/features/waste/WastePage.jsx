import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import BatchDetail from "../inventory/BatchDetail.jsx";
import {
  getReceivingContext,
  loadCatalogOptions,
} from "../inventory/inventoryApi.js";
import WasteDetail from "./WasteDetail.jsx";
import WasteForm from "./WasteForm.jsx";
import WasteHistory from "./WasteHistory.jsx";
import WasteInsights from './WasteInsights.jsx';
import './wasteWorkspace.css';

export default function WastePage({ onPendingChange }) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [selectedWasteId, setSelectedWasteId] = useState(null);
  const [selectedBatchId, setSelectedBatchId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getReceivingContext(controller.signal),
      loadCatalogOptions("products", controller.signal),
    ])
      .then(([context, products]) => {
        if (!controller.signal.aborted) setCatalog({ context, products });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [reloadCount]);

  if (error) {
    return (
      <div className="catalog-panel table-state" role="alert">
        <h3>Waste records are unavailable</h3>
        <p>{error.message}</p>
        <button
          className="button secondary"
          onClick={() => {
            setError(null);
            setReloadCount((value) => value + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="catalog-panel table-state" role="status">
        <LoaderCircle size={25} className="spin" />
        <h3>Loading waste records</h3>
        <p>Loading your products and store date.</p>
      </div>
    );
  }

  return (
    <div className="waste-page fl-waste-workspace">
      <header className="fl-module-intro"><span className="fl-eyebrow">WASTE MANAGEMENT</span><h1>Record waste, understand patterns.</h1><p>Choose the exact batch and reason, then review the loss before saving.</p></header>
      <WasteInsights businessDate={catalog.context.businessDate} timezone={catalog.context.timezone} revision={historyRevision} />
      <WasteForm
        products={catalog.products}
        context={catalog.context}
        onRecorded={() => setHistoryRevision((value) => value + 1)}
        onPendingChange={onPendingChange}
        onViewWaste={setSelectedWasteId}
        onViewBatch={setSelectedBatchId}
      />
      <WasteHistory
        products={catalog.products}
        context={catalog.context}
        revision={historyRevision}
        onViewWaste={setSelectedWasteId}
      />
      {selectedWasteId && (
        <WasteDetail
          wasteId={selectedWasteId}
          timezone={catalog.context.timezone}
          onClose={() => setSelectedWasteId(null)}
        />
      )}
      {selectedBatchId && (
        <BatchDetail
          parentLabel="Waste"
          batchId={selectedBatchId}
          onClose={() => setSelectedBatchId(null)}
        />
      )}
    </div>
  );
}
