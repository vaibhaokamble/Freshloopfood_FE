import Modal from "../../shared/components/Modal.jsx";
import { formatBusinessDate, formatEligibility } from "../inventory/formatters.js";
import {
  formatAnalysisTime,
  formatRiskExposure,
  formatRiskPercent,
  formatRiskQuantity,
  riskBandLabels,
  riskConfidenceLabels,
} from "./riskFormatters.js";

const forecastNotes = {
  BLOCKED: "Blocked stock is excluded from expected sales and does not use any forecast demand.",
  DATE_INELIGIBLE: "This batch had reached its expiry date when the snapshot was calculated, so it does not use any forecast demand.",
  PRODUCT_INACTIVE: "Stock for inactive products is excluded from expected sales and does not use any forecast demand.",
  INSUFFICIENT_HISTORY: "There were no complete observation days. Demand, surplus, and exposure are unavailable.",
  ZERO_RECENT_SALES: "There were zero completed sales across seven observed days. The baseline estimates zero expected sales for an eligible batch.",
};

export default function RiskDetail({ batch, run, timezone, onClose }) {
  const quantity = (value) => formatRiskQuantity(value, batch.unit);
  const { observationStartDate } = batch;
  const observedFrom = observationStartDate && observationStartDate > run.windowStart
    ? observationStartDate
    : run.windowStart;
  const inputs = [
    ["Snapshot completed", `${formatAnalysisTime(run.completedAt, timezone)} (${timezone})`],
    ["Snapshot business date", formatBusinessDate(run.businessDate)],
    ["Input revision", run.inputRevision],
    ["Forecast policy", run.policyVersion],
    ["Batch received", batch.receivedOn ? formatBusinessDate(batch.receivedOn) : "Unavailable"],
    ["Expiry date", formatBusinessDate(batch.expiresOn)],
    ["Batch status", { ACTIVE: "Active", BLOCKED: "Blocked" }[batch.batchStatus]],
    ["Product status", batch.productActive == null ? null : batch.productActive ? "Active" : "Inactive"],
    ["Forecast eligibility", formatEligibility(batch.eligibility)],
    ["Physical stock at run", quantity(batch.quantity)],
    ["Days remaining (d)", batch.daysRemaining],
    ["Selling price per unit at run", formatRiskExposure(batch.sellingPrice)],
    ["Lookback starts", formatBusinessDate(run.windowStart)],
    ["Lookback ends (excluded)", formatBusinessDate(run.windowEndExclusive)],
    ["First receipt date", observationStartDate ? formatBusinessDate(observationStartDate) : "Unavailable"],
    ["Observed from", batch.observedDays > 0 ? formatBusinessDate(observedFrom) : "Unavailable"],
    ["Complete observed days", batch.observedDays],
    ["Historical sales units", quantity(batch.salesUnits)],
    ["Average daily demand (D)", batch.averageDailyDemand == null
      ? "Unavailable"
      : `${quantity(batch.averageDailyDemand)} / day`],
  ];
  const estimates = [
    ["Confidence", riskConfidenceLabels[batch.confidence]],
    ["Earlier FEFO allocations (A)", quantity(batch.priorExpectedUnits)],
    ["Expected sell-through", quantity(batch.expectedUnits)],
    ["Potential surplus", quantity(batch.surplusUnits)],
    ["Risk percentage", formatRiskPercent(batch.riskPercent)],
    ["Risk band", riskBandLabels[batch.band]],
    ["Estimated retail exposure", formatRiskExposure(batch.retailExposure)],
  ];

  return (
    <Modal
      eyebrow="RISK REVIEW"
      title={batch.productName}
      description={`Batch ${batch.batchCode} · ${batch.sku}`}
      onClose={onClose}
    >
      <section className="risk-calculation" aria-labelledby="forecast-estimate-heading">
        <h3 id="forecast-estimate-heading">Forecast estimate</h3>
        {forecastNotes[batch.reason] && <p>{forecastNotes[batch.reason]}</p>}
        {batch.confidence === "LOW" && (
          <p>Fewer than seven complete observation days give this estimate low confidence.</p>
        )}
        <dl className="detail-list risk-detail-list">
          {estimates.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value ?? "Unavailable"}</dd></div>
          ))}
        </dl>
      </section>
      <section className="risk-calculation" aria-labelledby="forecast-inputs-heading">
        <h3 id="forecast-inputs-heading">Captured inputs</h3>
        <dl className="detail-list risk-detail-list">
          {inputs.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value ?? "Unavailable"}</dd></div>
          ))}
        </dl>
      </section>
      <section className="risk-calculation" aria-labelledby="forecast-method-heading">
        <h3 id="forecast-method-heading">How the estimate is calculated</h3>
        <p>
          The baseline uses completed sales over the last seven complete store-local days,
          starting no earlier than the first receipt date. Zero-sale days count. Today’s
          sales affect physical stock and enter demand after the day completes. Receipts and
          waste are excluded from demand. The baseline does not adjust for stockouts or promotions.
        </p>
        <p>
          Eligible batches are considered in first-expired, first-out (FEFO) order.
          Earlier eligible batches receive the first share of expected demand.
        </p>
        <ul>
          <li>Daily demand = historical sales units ÷ complete observed days</li>
          <li>Remaining demand by expiry = max(0, D × d − A)</li>
          <li>Expected sell-through = min(physical stock, remaining demand by expiry)</li>
          <li>Potential surplus = physical stock − expected sell-through</li>
          <li>Risk percentage = 100 × potential surplus ÷ physical stock</li>
          <li>Estimated retail exposure = potential surplus × selling price per unit</li>
        </ul>
        <p>Actual disposal quantities and costs are recorded in Waste.</p>
      </section>
    </Modal>
  );
}
