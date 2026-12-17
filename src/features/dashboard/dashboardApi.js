import { listRecords } from "../../shared/api/httpClient.js";
import { shiftDate } from './dashboardModel.js';

export function getDashboard(filters, signal) {
  return listRecords("dashboard", filters, signal);
}

export async function loadDashboardRecords(resource, filters, signal) {
  const first = await listRecords(resource, { ...filters, page: 0, size: 100 }, signal);
  // Never present a partial inventory valuation or sales total as complete.
  if (first.totalPages > 100) throw new Error('This overview is too large to load. Open the full workspace to review these records.');
  const items = [...first.items];
  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await listRecords(resource, { ...filters, page, size: 100 }, signal);
    if (next.totalElements !== first.totalElements) throw new Error('Records changed while loading. Refresh to get an updated overview.');
    items.push(...next.items);
  }
  if (items.length !== first.totalElements || new Set(items.map(item => item.id)).size !== items.length) throw new Error('Records changed while loading. Refresh to get an updated overview.');
  return items;
}
export async function loadDashboardPanels(summary, signal, onResult) {
  const range = { from: shiftDate(summary.businessDate, -6), to: summary.businessDate };
  const requests = {
    batches: () => loadDashboardRecords('batches', { includeEmpty: false }, signal),
    orders: () => loadDashboardRecords('purchase-orders', { openOnly: true }, signal),
    alerts: () => loadDashboardRecords('alerts', { type: 'LOW_STOCK', status: 'OPEN', includeClosed: false }, signal),
    sales: () => loadDashboardRecords('sales', range, signal),
    waste: async () => (await listRecords('waste', { ...range, page: 0, size: 6 }, signal)).items,
  };
  await Promise.all(Object.entries(requests).map(async ([key, request]) => {
    try { const data = await request(); if (!signal.aborted) onResult(key, { data }); }
    catch (error) { if (!signal.aborted) onResult(key, { error: error.message }); }
  }));
}
