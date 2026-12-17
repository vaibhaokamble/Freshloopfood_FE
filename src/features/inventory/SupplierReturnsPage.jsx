import { useEffect, useState } from 'react';
import { LoaderCircle, RotateCcw } from 'lucide-react';
import { loadCatalogOptions } from './inventoryApi.js';
import BatchList from './BatchList.jsx';
import BatchDetail from './BatchDetail.jsx';
import './supplierReturns.css';
export default function SupplierReturnsPage() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [revision, setRevision] = useState(0);
  const [batchId, setBatchId] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    loadCatalogOptions('products', controller.signal).then(data => { if (!controller.signal.aborted) setProducts(data); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [retry]);
  return <div className="fl-returns"><header className="fl-module-intro"><span className="fl-eyebrow">SUPPLIER RETURNS</span><h1>Send stock back with a clear record.</h1><p>Find the exact batch, check its physical balance, then review the return before saving.</p></header>
    <div className="fl-returns-steps"><span>1 · Select product and batch</span><span>2 · Enter quantity and reason</span><span>3 · Review and confirm</span></div>
    <div className="fl-returns-note"><RotateCcw size={20} /><p>Open a batch below and choose <strong>Record supplier return</strong>. The batch detail also shows its return history and stock movements.</p></div>
    {error ? <div role="alert" className="catalog-panel table-state"><p>{error}</p><button className="button secondary" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : !products ? <p role="status"><LoaderCircle size={18} className="spin" /> Loading products…</p> : <BatchList products={products} revision={revision} onViewBatch={setBatchId} title="Choose a batch to return" />}
    {batchId && <BatchDetail batchId={batchId} parentLabel="Supplier returns" onClose={() => setBatchId(null)} onChanged={() => setRevision(value => value + 1)} />}
  </div>;
}
