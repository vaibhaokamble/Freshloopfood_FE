export { formatCurrency } from "../../shared/formatters/currency.js";

export function formatBusinessDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

export function nextBusinessDate(value) {
  const date = new Date(value + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function formatEligibility(eligibility) {
  return (
    {
      ELIGIBLE: "Eligible",
      BLOCKED: "Blocked",
      DATE_INELIGIBLE: "Expiry reached",
      PRODUCT_INACTIVE: "Product inactive",
      EMPTY: "Empty",
    }[eligibility] || eligibility
  );
}
