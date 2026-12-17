import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatBusinessDate, formatEligibility } from "../inventory/formatters.js";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import {
  formatRiskExposure,
  formatRiskPercent,
  formatRiskQuantity,
  riskBandLabels,
  riskConfidenceLabels,
} from "./riskFormatters.js";

export default function RiskTable({ snapshotPage, busy, onSelect, onPageChange }) {
  const { items, page, totalPages, totalElements } = snapshotPage;

  return (
    <>
      <div className="table-region" role="region" aria-label="Batch risk estimates" tabIndex={0} aria-busy={busy}>
        <table>
          <thead>
            <tr>
              <th scope="col">Product / batch</th>
              <th scope="col">Expiry</th>
              <th scope="col">Physical stock</th>
              <th scope="col">Potential surplus</th>
              <th scope="col">Risk / confidence</th>
              <th scope="col">Est. retail exposure</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((batch) => (
              <tr key={batch.batchId}>
                <td>
                  <div className="fl-risk-product"><ProductImage name={batch.productName} size={64} /><span><strong>{batch.productName}</strong><small>{batch.batchCode} · {batch.sku} · {batch.unit}</small></span></div>
                </td>
                <td>
                  {formatBusinessDate(batch.expiresOn)}
                  {batch.daysRemaining <= 3 && (
                    <span className="sale-sku">
                      {batch.daysRemaining <= 0 ? "Expiry reached" : batch.daysRemaining === 1 ? 'Expires tomorrow' : `Expires in ${batch.daysRemaining} days`}
                    </span>
                  )}
                </td>
                <td className="price">{formatRiskQuantity(batch.quantity, batch.unit)}</td>
                <td>{formatRiskQuantity(batch.surplusUnits, batch.unit)}</td>
                <td>
                  <span className="status risk-band" data-band={batch.band}>
                    {riskBandLabels[batch.band]}
                    {batch.riskPercent != null && ` · ${formatRiskPercent(batch.riskPercent)}`}
                  </span>
                  <span className="sale-sku">
                    {batch.eligibility === "ELIGIBLE"
                      ? riskConfidenceLabels[batch.confidence]
                      : formatEligibility(batch.eligibility)}
                  </span>
                </td>
                <td className="price">{formatRiskExposure(batch.retailExposure)}<small className="fl-risk-suggestion">{batch.eligibility !== 'ELIGIBLE' ? 'Review stock eligibility.' : batch.daysRemaining <= 3 ? 'Prioritize this batch for sale.' : batch.band === 'HIGH' || batch.band === 'CRITICAL' ? 'Review demand and stock soon.' : 'Monitor this batch.'}</small></td>
                <td>
                  <button
                    type="button"
                    className="row-action"
                    aria-label={`View calculation for ${batch.productName}, batch ${batch.batchCode}`}
                    onClick={() => onSelect(batch)}
                  >
                    View calculation
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="table-footer">
        <span>{totalElements} {totalElements === 1 ? "batch" : "batches"}</span>
        {totalPages > 1 && (
          <div className="pagination" aria-label="Risk estimates pagination">
            <button
              type="button"
              className="icon-button"
              aria-label="Previous risk page"
              disabled={busy || page === 0}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            <span>Page {page + 1} of {totalPages}</span>
            <button
              type="button"
              className="icon-button"
              aria-label="Next risk page"
              disabled={busy || page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </footer>
    </>
  );
}
