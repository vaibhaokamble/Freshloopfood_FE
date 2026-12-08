import { useState } from "react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import { formatCurrency } from "./formatters.js";

export default function SupplierReturnHistory({ batchId, unit, revision }) {
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const { data, loading, error } = useCatalog("batches/" + batchId + "/supplier-returns", { page, size: 5 }, revision + retry, true);
  return <section aria-label="Supplier return history"><h3 className="movement-heading">Supplier return history</h3>
    {loading ? <p role="status">Loading supplier returns…</p> : error ? <div role="alert" className="error-notice">{error.message}
      <button type="button" className="text-button" onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      : !data?.items.length ? <p>No supplier returns recorded for this batch</p> : <>
        <ol className="movement-list">{data.items.map(item => <li key={item.id}>
          <div><strong>{item.quantity} {unit} returned</strong><span>{formatCurrency(item.totalCost)}</span></div>
          <p>{item.reason}</p><p>{item.actorLabel} · {new Date(item.createdAt).toLocaleString("en-IN")}</p>
        </li>)}</ol>
        {data.totalPages > 1 && <div className="pagination"><button type="button" className="button secondary" disabled={page === 0}
          onClick={() => setPage(value => value - 1)}>Previous returns</button><span>Page {page + 1}</span>
          <button type="button" className="button secondary" disabled={page + 1 >= data.totalPages}
            onClick={() => setPage(value => value + 1)}>Next returns</button></div>}
      </>}
  </section>;
}
