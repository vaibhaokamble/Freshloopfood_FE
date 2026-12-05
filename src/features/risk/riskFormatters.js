import { formatCurrency } from "../../shared/formatters/currency.js";

const quantityNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });
const percentNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });

export const riskBandLabels = {
  NONE: "None",
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
  UNAVAILABLE: "Unavailable",
};

export const riskConfidenceLabels = {
  BASELINE: "Baseline",
  LOW: "Low confidence",
  INSUFFICIENT_HISTORY: "Insufficient history",
};

export function formatRiskQuantity(value, unit) {
  return value == null ? "Unavailable" : `${quantityNumber.format(value)} ${unit}`;
}

export function formatRiskExposure(value) {
  return value == null ? "Unavailable" : formatCurrency(value);
}

export function formatRiskPercent(value) {
  return value == null ? "Unavailable" : `${percentNumber.format(value)}%`;
}

export function formatAnalysisTime(value, timezone) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: timezone,
  }).format(new Date(value));
}
