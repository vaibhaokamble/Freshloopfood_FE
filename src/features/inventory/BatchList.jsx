import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
} from "lucide-react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import { formatBusinessDate, formatEligibility } from "./formatters.js";

export default function BatchList({
  products,
  revision,
  onViewBatch,
  title = "Received batches",
}) {
  const [productId, setProductId] = useState("");
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  useEffect(() => {
    setPage(0);
  }, [revision]);
  const { data, loading, error } = useCatalog(
    "batches",
    { productId, status, includeEmpty, page, size: 10 },
    revision + refreshCount,
  );
  return (
    <section
      className="catalog-panel batch-panel"
      aria-labelledby="batch-heading"
    >
      <div className="panel-heading">
        <div className="panel-title">
          <h2 id="batch-heading">{title}</h2>
          {data && <span className="result-badge">{data.totalElements}</span>}
        </div>
        <button
          type="button"
          className="text-button"
          disabled={loading}
          onClick={() => setRefreshCount((value) => value + 1)}
        >
          <RefreshCw size={15} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>
      <div className="batch-toolbar">
        <p>
          Earliest expiry first. Physical quantities include stock that has
          reached its expiry date.
        </p>
        <div className="batch-filters">
          <div className="select-wrap">
            <select
              aria-label="Filter batches by product"
              value={productId}
              onChange={(event) => {
                setProductId(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>
          <div className="select-wrap">
            <select
              aria-label="Filter batches by status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All review statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
            </select>
            <ChevronDown size={14} />
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={includeEmpty}
              onChange={(event) => {
                setIncludeEmpty(event.target.checked);
                setPage(0);
              }}
            />
            Include empty batches
          </label>
        </div>
      </div>
      <div
        className="table-region"
        role="region"
        aria-label="Received batches table"
        tabIndex={0}
        aria-busy={loading}
      >
        {loading ? (
          <div className="table-state" role="status">
            Loading batches…
          </div>
        ) : error ? (
          <div className="table-state" role="alert">
            <h3>Couldn’t load batches</h3>
            <p>{error.message}</p>
            <button
              type="button"
              className="button secondary"
              onClick={() => setRefreshCount((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : !data.items.length ? (
          <div className="table-state">
            <Package size={28} />
            <h3>
              {productId || status || includeEmpty
                ? "No matching batches"
                : "No received batches yet"}
            </h3>
            <p>
              {productId || status || includeEmpty
                ? "No batches match these filters. Adjust your product or review status."
                : "Your saved delivery will appear here with its own expiry date."}
            </p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product / batch</th>
                <th>Supplier</th>
                <th>Physical stock</th>
                <th>Expiry</th>
                <th>Review status</th>
                <th>Eligibility</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((batch) => (
                <tr key={batch.id}>
                  <td>
                    <button
                      className="batch-name"
                      onClick={() => onViewBatch(batch.id)}
                    >
                      <strong>{batch.productName}</strong>
                      <span>{batch.batchCode}</span>
                    </button>
                  </td>
                  <td>{batch.supplierName}</td>
                  <td className="price">
                    {batch.availableQuantity}{" "}
                    <span className="unit">{batch.unit}</span>
                  </td>
                  <td>{formatBusinessDate(batch.expiresOn)}</td>
                  <td>
                    <span
                      className={
                        "status " +
                        (batch.status === "ACTIVE" ? "active" : "inactive")
                      }
                    >
                      {batch.status === "ACTIVE" ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={
                        "status " +
                        (batch.eligibility === "ELIGIBLE"
                          ? "active"
                          : "inactive")
                      }
                    >
                      {formatEligibility(batch.eligibility)}
                    </span>
                  </td>
                  <td>
                    <button
                      className="row-action"
                      aria-label={"View batch " + batch.batchCode}
                      onClick={() => onViewBatch(batch.id)}
                    >
                      View
                      <ChevronRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <footer className="table-footer">
        <span>{!loading && data ? data.totalElements + " batches" : ""}</span>
        <div className="pagination">
          <button
            className="icon-button"
            aria-label="Previous batch page"
            disabled={loading || page === 0}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft size={17} />
          </button>
          <span>Page {page + 1}</span>
          <button
            className="icon-button"
            aria-label="Next batch page"
            disabled={loading || !data || page + 1 >= data.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </footer>
    </section>
  );
}
