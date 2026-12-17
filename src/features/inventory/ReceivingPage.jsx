import { useEffect, useState } from "react";
import { LoaderCircle, ClipboardList, PackagePlus, ArrowUpRight } from "lucide-react";
import { getReceivingContext, loadCatalogOptions } from "./inventoryApi.js";
import ReceivingForm from "./ReceivingForm.jsx";
import BatchList from "./BatchList.jsx";
import BatchDetail from "./BatchDetail.jsx";
import './receivingWorkspace.css';

export default function ReceivingPage({ onReceived, onPendingChange, onNavigate }) {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [directOpen, setDirectOpen] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    setCatalog(null);
    Promise.all([
      getReceivingContext(controller.signal),
      loadCatalogOptions("products", controller.signal),
      loadCatalogOptions("suppliers", controller.signal),
    ])
      .then(([context, products, suppliers]) => {
        if (!controller.signal.aborted)
          setCatalog({ context, products, suppliers });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [reloadCount]);

  if (error)
    return (
      <div className="catalog-panel table-state" role="alert">
        <h3>Receiving is unavailable</h3>
        <p>{error.message}</p>
        <p>
          Check that the updated backend is running and both catalog screens are
          available.
        </p>
        <button
          type="button"
          className="button secondary"
          onClick={() => setReloadCount((value) => value + 1)}
        >
          Try again
        </button>
      </div>
    );
  if (!catalog)
    return (
      <div className="catalog-panel table-state" role="status">
        <LoaderCircle className="spin" size={25} />
        <h3>Preparing your receipt</h3>
        <p>Loading your store date, products and suppliers.</p>
      </div>
    );

  return (
    <div className="receiving-page fl-receiving">
      <header className="fl-receiving-intro"><span className="fl-eyebrow">DELIVERIES</span><h1>What are you receiving today?</h1><p>Choose the right path so quantities are checked against the correct record.</p></header>
      <div className="fl-receiving-choices" role="group" aria-label="Receiving method">
        <button type="button" onClick={() => onNavigate('purchase-orders')}><ClipboardList size={24} /><span><strong>Receive against an order</strong><small>Match a planned delivery to its remaining quantity.</small></span><ArrowUpRight size={18} /></button>
        <button type="button" aria-pressed={directOpen} onClick={() => setDirectOpen(true)}><PackagePlus size={24} /><span><strong>Receive direct stock</strong><small>Record a delivery without a purchase order.</small></span><ArrowUpRight size={18} /></button>
      </div>
      {directOpen && <ReceivingForm
        context={catalog.context}
        products={catalog.products}
        suppliers={catalog.suppliers}
        onPendingChange={onPendingChange}
        onReceived={() => {
          setRevision((value) => value + 1);
          onReceived();
        }}
        onViewBatch={setSelectedBatchId}
      />}
      <BatchList
        products={catalog.products}
        revision={revision}
        onViewBatch={setSelectedBatchId}
      />
      {selectedBatchId && (
        <BatchDetail
          parentLabel="Receive stock"
          batchId={selectedBatchId}
          onClose={() => setSelectedBatchId(null)}
          onChanged={() => setRevision((value) => value + 1)}
        />
      )}
    </div>
  );
}
