import { formatCurrency } from "../../shared/formatters/currency.js";

export default function SaleSummary({ sale }) {
  return (
    <div className="sale-summary">
      <div className="sale-result-heading">
        <div>
          <span className="section-label">Confirmed sale</span>
          <h3>{sale.productName}</h3>
          <p>
            {sale.quantity} {sale.unit} ·{" "}
            {new Date(sale.createdAt).toLocaleString("en-IN")}
          </p>
        </div>
        <strong className="sale-total">{formatCurrency(sale.total)}</strong>
      </div>
      <dl className="detail-list">
        <div>
          <dt>SKU</dt>
          <dd>{sale.sku}</dd>
        </div>
        <div>
          <dt>Price per unit at sale</dt>
          <dd>{formatCurrency(sale.unitPrice)}</dd>
        </div>
        <div>
          <dt>Recorded by</dt>
          <dd>{sale.actorLabel}</dd>
        </div>
      </dl>
      <h3 className="movement-heading">Batches used · earliest expiry first (FEFO)</h3>
      <ol className="sale-allocation-list">
        {sale.allocations.map((allocation) => (
          <li key={allocation.batchId}>
            <span>{allocation.batchCode}</span>
            <strong>
              {allocation.quantity} {sale.unit}
            </strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
