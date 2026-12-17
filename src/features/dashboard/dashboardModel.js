// Display summaries of saved records. Billing, eligibility and risk remain server-owned.
export function shiftDate(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function businessDateOf(instant, timezone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(instant));
  const part = type => parts.find(value => value.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function toPaise(value) {
  if (value == null || !/^\d+(\.\d{1,2})?$/.test(String(value))) return null;
  const [whole, fraction = ''] = String(value).split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}
export function fromPaise(value) { return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`; }
export function inventoryValue(batches) {
  let total = 0n;
  for (const batch of batches) {
    const cost = toPaise(batch.unitCost);
    if (cost == null || !Number.isSafeInteger(batch.availableQuantity) || batch.availableQuantity < 0) return null;
    total += cost * BigInt(batch.availableQuantity);
  }
  return fromPaise(total);
}
export function salesTrend(sales, today, timezone) {
  const days = Array.from({ length: 7 }, (_, index) => ({ date: shiftDate(today, index - 6), paise: 0n, count: 0 }));
  for (const sale of sales) {
    const day = days.find(item => item.date === businessDateOf(sale.createdAt, timezone));
    if (!day) continue;
    const total = toPaise(sale.total);
    if (total == null) throw new Error('A saved sale is missing its value. Open sales history to review it.');
    day.paise += total; day.count += 1;
  }
  return days.map(({ paise, ...day }) => ({ ...day, value: fromPaise(paise) }));
}
export function expiringBatches(batches, today) {
  return batches.filter(batch => batch.availableQuantity > 0 && batch.expiresOn <= shiftDate(today, 7))
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn) || a.productName.localeCompare(b.productName));
}
export function reorderSuggestions(alerts, batches, orders) {
  const seen = new Set();
  return alerts.filter(alert => {
    if (!alert.conditionActive || seen.has(alert.sku)) return false;
    seen.add(alert.sku); return true;
  }).map(alert => {
    const batch = batches?.find(item => item.id === alert.batchId);
    return { ...alert, unit: batch?.unit, outstanding: orders == null ? null : orders.filter(order => order.sku === alert.sku).reduce((sum, order) => sum + Number(order.remainingQuantity), 0) };
  });
}
export function recentActivity(sales, waste) {
  return [...sales.map(item => ({ ...item, kind: 'sale', value: item.total })), ...waste.map(item => ({ ...item, kind: 'waste', value: item.totalCost }))]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
}
