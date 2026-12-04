export const wasteReasonLabels = {
  EXPIRED: "Expired",
  DAMAGED: "Damaged",
  SPOILED: "Spoiled",
  OTHER: "Other",
};

export function formatWasteTime(value, timezone) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}
