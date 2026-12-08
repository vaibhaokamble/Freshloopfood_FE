import { useState } from "react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";

export default function StockCountHistory({ batchId, unit, revision }) {
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const { data, loading, error } = useCatalog("batches/" + batchId + "/stock-counts", { page, size: 5 }, revision + retry, true);
  return <section aria-label="Stock-count history"><h3 className="movement-heading">Stock-count history</h3>
    {loading ? <p role="status">Loading stock counts…</p> : error ? <div role="alert" className="error-notice">{error.message}
      <button type="button" className="text-button" onClick={() => setRetry(value => value + 1)}>Try again</button></div>
      : !data?.items.length ? <p>No physical counts recorded for this batch</p> : <>
        <ol className="movement-list">{data.items.map(count => <li key={count.id}>
          <div><strong>{count.previousQuantity} → {count.countedQuantity} {unit}</strong>
            <span>{count.delta > 0 ? "+" : ""}{count.delta} {unit}</span></div>
          <p>{count.reason}</p><p>{count.actorLabel} · {new Date(count.createdAt).toLocaleString("en-IN")}</p>
        </li>)}</ol>
        {data.totalPages > 1 && <div className="pagination">
          <button type="button" className="button secondary" disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous counts</button>
          <span>Page {page + 1}</span>
          <button type="button" className="button secondary" disabled={page + 1 >= data.totalPages} onClick={() => setPage(value => value + 1)}>Next counts</button>
        </div>}
      </>}
  </section>;
}
