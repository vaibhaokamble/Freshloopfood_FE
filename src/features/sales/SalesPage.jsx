import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import {
  getReceivingContext,
  loadCatalogOptions,
} from "../inventory/inventoryApi.js";
import SaleForm from "./SaleForm.jsx";
import SaleHistory from "./SaleHistory.jsx";
import SaleDetail from "./SaleDetail.jsx";
import './salesWorkspace.css';

export default function SalesPage({ onPendingChange }) {
  const [catalog, setCatalog] = useState(null),
    [error, setError] = useState(null),
    [reloadCount, setReloadCount] = useState(0),
    [revision, setRevision] = useState(0),
    [selectedSaleId, setSelectedSaleId] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setError(null);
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
  if (error)
    return (
      <div className="catalog-panel table-state" role="alert">
        <h3>Sales are unavailable</h3>
        <p>{error.message}</p>
        <button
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
        <LoaderCircle size={25} className="spin" />
        <h3>Preparing sales</h3>
        <p>Loading your products and store date.</p>
      </div>
    );
  return (
    <div className="sales-page fl-sales">
      <header className="fl-sales-intro"><span className="fl-eyebrow">SALES & BILLING</span><h1>Ready for the next customer.</h1><p>Find a product, check eligible stock, and complete the sale.</p></header>
      <SaleForm
        products={catalog.products}
        context={catalog.context}
        onRecorded={() => setRevision((value) => value + 1)}
        onPendingChange={onPendingChange}
        onViewSale={setSelectedSaleId}
      />
      <SaleHistory
        products={catalog.products}
        context={catalog.context}
        revision={revision}
        onViewSale={setSelectedSaleId}
      />
      {selectedSaleId && (
        <SaleDetail
          saleId={selectedSaleId}
          onClose={() => setSelectedSaleId(null)}
        />
      )}
    </div>
  );
}
