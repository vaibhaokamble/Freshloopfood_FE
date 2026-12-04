import { formatCurrency } from "../../shared/formatters/currency.js";
import { formatWasteTime, wasteReasonLabels } from "./wasteFormatters.js";

export default function WasteSummary({ waste, timezone }) {
  return (
    <>
      <div className="sale-result-heading">
        <div>
          <h3>{waste.productName}</h3>
          <p>
            {waste.quantity} {waste.unit} disposed · {formatWasteTime(waste.createdAt, timezone)}
          </p>
        </div>
        <div>
          <p>Total cost</p>
          <strong className="sale-total">{formatCurrency(waste.totalCost)}</strong>
        </div>
      </div>
      <dl className="detail-list waste-detail-list">
        <div><dt>SKU</dt><dd>{waste.sku}</dd></div>
        <div><dt>Batch</dt><dd>{waste.batchCode}</dd></div>
        <div><dt>Reason</dt><dd>{wasteReasonLabels[waste.reason]}</dd></div>
        <div><dt>Captured unit cost</dt><dd>{formatCurrency(waste.unitCost)}</dd></div>
        <div><dt>Recorded by</dt><dd>{waste.actorLabel}</dd></div>
        {waste.note && <div><dt>Note</dt><dd>{waste.note}</dd></div>}
      </dl>
    </>
  );
}
