import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ReceiptText } from "lucide-react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import { formatCurrency } from "../../shared/formatters/currency.js";

export default function SaleHistory({
  products,
  context,
  revision,
  onViewSale,
}) {
  const initialStart = new Date(context.businessDate + "T00:00:00Z");
  initialStart.setUTCDate(initialStart.getUTCDate() - 30);
  const [filters, setFilters] = useState({
    productId: "",
    from: initialStart.toISOString().slice(0, 10),
    to: context.businessDate,
  });
  const [draftFilters, setDraftFilters] = useState(filters),
    [filterError, setFilterError] = useState(null),
    [page, setPage] = useState(0),
    [refreshCount, setRefreshCount] = useState(0);
  useEffect(() => {
    setPage(0);
  }, [revision]);
  const history = useCatalog(
    "sales",
    { ...filters, page, size: 10 },
    revision + refreshCount,
  );
  function applyFilters(event) {
    event.preventDefault();
    const range =
      (new Date(draftFilters.to + "T00:00:00Z") -
        new Date(draftFilters.from + "T00:00:00Z")) /
      86400000;
    if (!Number.isFinite(range) || range < 0 || range > 365) {
      setFilterError(
        "Choose a date range of at most 366 days, with the end on or after the start.",
      );
      return;
    }
    setFilterError(null);
    setPage(0);
    setFilters({ ...draftFilters });
  }
  return (
    <section className="catalog-panel" aria-labelledby="sale-history-heading">
      <div className="panel-heading">
        <div className="panel-title">
          <ReceiptText size={18} />
          <h2 id="sale-history-heading">Sales history</h2>
          {history.data && (
            <span className="result-badge">{history.data.totalElements}</span>
          )}
        </div>
        <button
          className="text-button"
          disabled={history.loading}
          onClick={() => setRefreshCount((value) => value + 1)}
        >
          Refresh history
        </button>
      </div>
      <form className="sale-history-filters" onSubmit={applyFilters}>
        <label>
          Product
          <select
            aria-label="Filter sales by product"
            value={draftFilters.productId}
            onChange={(event) =>
              setDraftFilters((value) => ({
                ...value,
                productId: event.target.value,
              }))
            }
          >
            <option value="">All products</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            aria-label="Sales from date"
            type="date"
            required
            value={draftFilters.from}
            onChange={(event) =>
              setDraftFilters((value) => ({
                ...value,
                from: event.target.value,
              }))
            }
          />
        </label>
        <label>
          To
          <input
            aria-label="Sales to date"
            type="date"
            required
            value={draftFilters.to}
            onChange={(event) =>
              setDraftFilters((value) => ({ ...value, to: event.target.value }))
            }
          />
        </label>
        <button className="button secondary">Apply filters</button>
      </form>
      <p className="sale-history-note">
        Dates use {context.timezone}. Amounts use the price captured for each
        completed sale.
      </p>
      {filterError && (
        <div className="error-notice" role="alert">
          {filterError}
        </div>
      )}
      <div
        className="table-region"
        role="region"
        aria-label="Sales history table"
        tabIndex={0}
        aria-busy={history.loading}
      >
        {history.loading ? (
          <div className="table-state" role="status">
            Loading sales…
          </div>
        ) : history.error ? (
          <div className="table-state" role="alert">
            <h3>Sales could not be loaded</h3>
            <p>{history.error.message}</p>
            <button
              className="button secondary"
              onClick={() => setRefreshCount((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : !history.data.items.length ? (
          <div className="table-state">
            <ReceiptText size={26} />
            <h3>No sales in this range</h3>
            <p>Record a sale or adjust the product and date filters.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Captured price</th>
                <th>Total</th>
                <th>Recorded</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {history.data.items.map((sale) => (
                <tr key={sale.id}>
                  <td>
                    <strong>{sale.productName}</strong>
                    <span className="sale-sku">{sale.sku}</span>
                  </td>
                  <td>
                    {sale.quantity} {sale.unit}
                  </td>
                  <td>{formatCurrency(sale.unitPrice)}</td>
                  <td className="price">{formatCurrency(sale.total)}</td>
                  <td>{new Date(sale.createdAt).toLocaleString("en-IN")}</td>
                  <td>
                    <button
                      className="row-action"
                      aria-label={"View sale for " + sale.productName}
                      onClick={() => onViewSale(sale.id)}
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
      <footer className="table-footer">
        <span>
          {history.data && !history.loading
            ? history.data.totalElements + " sales"
            : ""}
        </span>
        <div className="pagination">
          <button
            className="icon-button"
            aria-label="Previous sales page"
            disabled={history.loading || page === 0}
            onClick={() => setPage((value) => value - 1)}
          >
            <ChevronLeft size={17} />
          </button>
          <span>Page {page + 1}</span>
          <button
            className="icon-button"
            aria-label="Next sales page"
            disabled={
              history.loading ||
              !history.data ||
              page + 1 >= history.data.totalPages
            }
            onClick={() => setPage((value) => value + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </footer>
    </section>
  );
}
