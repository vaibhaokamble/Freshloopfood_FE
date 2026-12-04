import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import { formatCurrency } from "../../shared/formatters/currency.js";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import { formatWasteTime, wasteReasonLabels } from "./wasteFormatters.js";

export default function WasteHistory({ products, context, revision, onViewWaste }) {
  const [filters, setFilters] = useState({ productId: "", from: "", to: "" });
  const [draftFilters, setDraftFilters] = useState(filters);
  const [filterError, setFilterError] = useState(null);
  const [page, setPage] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const history = useCatalog(
    "waste",
    { ...filters, page, size: 10 },
    revision + refreshCount,
  );

  useEffect(() => setPage(0), [revision]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setDraftFilters((previous) => ({ ...previous, [name]: value }));
    setFilterError(null);
  }

  function applyFilters(event) {
    event.preventDefault();
    const { from, to } = draftFilters;
    const range = (Date.parse(to) - Date.parse(from)) / 86400000;
    if ((from || to) && (!Number.isFinite(range) || range < 0 || range > 365)) {
      setFilterError("Choose a date range of at most 366 days, with the end on or after the start.");
      return;
    }
    setFilterError(null);
    setPage(0);
    setFilters(draftFilters);
  }

  function refreshHistory() {
    setPage(0);
    setRefreshCount((value) => value + 1);
  }

  return (
    <section className="catalog-panel" aria-labelledby="waste-history-heading">
      <div className="panel-heading">
        <div className="panel-title">
          <ReceiptText size={18} />
          <h2 id="waste-history-heading">Waste history</h2>
          {history.data && (
            <span className="result-badge">{history.data.totalElements}</span>
          )}
        </div>
        <button className="text-button" disabled={history.loading} onClick={refreshHistory}>
          Refresh history
        </button>
      </div>
      <form className="sale-history-filters" onSubmit={applyFilters}>
        <label>
          Product
          <select
            aria-label="Filter waste by product"
            name="productId"
            value={draftFilters.productId}
            onChange={updateFilter}
          >
            <option value="">All products</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} · {product.sku}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            aria-label="Waste from date"
            name="from"
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            value={draftFilters.from}
            onChange={updateFilter}
          />
        </label>
        <label>
          To
          <input
            aria-label="Waste to date"
            name="to"
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            value={draftFilters.to}
            onChange={updateFilter}
          />
        </label>
        <button className="button secondary">Apply filters</button>
      </form>
      <p className="sale-history-note">
        Leave both dates blank to show the past 30 days through today in {context.timezone}.
      </p>
      {filterError && <div className="error-notice" role="alert">{filterError}</div>}
      <div
        className="table-region"
        role="region"
        aria-label="Waste history table"
        tabIndex={0}
        aria-busy={history.loading}
      >
        {history.loading ? (
          <div className="table-state" role="status">Loading waste records…</div>
        ) : history.error ? (
          <div className="table-state" role="alert">
            <h3>Waste records could not be loaded</h3>
            <p>{history.error.message}</p>
            <button className="button secondary" onClick={refreshHistory}>Try again</button>
          </div>
        ) : !history.data.items.length ? (
          <div className="table-state">
            <ReceiptText size={26} />
            <h3>No disposals in this range</h3>
            <p>Record a disposal or adjust the product and date filters.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product / batch</th>
                <th>Quantity</th>
                <th>Reason</th>
                <th>Total cost</th>
                <th>Recorded</th>
                <th>Recorded by</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {history.data.items.map((waste) => (
                <tr key={waste.id}>
                  <td>
                    <strong>{waste.productName}</strong>
                    <span className="sale-sku">{waste.batchCode}</span>
                  </td>
                  <td>{waste.quantity} {waste.unit}</td>
                  <td>{wasteReasonLabels[waste.reason]}</td>
                  <td className="price">{formatCurrency(waste.totalCost)}</td>
                  <td>{formatWasteTime(waste.createdAt, context.timezone)}</td>
                  <td>{waste.actorLabel}</td>
                  <td>
                    <button
                      className="row-action"
                      aria-label={"View disposal for " + waste.productName + ", batch " + waste.batchCode}
                      onClick={() => onViewWaste(waste.id)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {history.data?.totalPages > 1 && (
        <footer className="table-footer">
          <span>{history.data.totalElements} disposals</span>
          <div className="pagination">
            <button
              className="icon-button"
              aria-label="Previous waste page"
              disabled={history.loading || page === 0}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <span>Page {page + 1}</span>
            <button
              className="icon-button"
              aria-label="Next waste page"
              disabled={history.loading || page + 1 >= history.data.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </footer>
      )}
    </section>
  );
}
