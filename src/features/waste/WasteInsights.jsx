import { useEffect, useState } from 'react';
import { loadCatalogOptions } from '../inventory/inventoryApi.js';
import { shiftDate, toPaise, fromPaise, businessDateOf } from '../dashboard/dashboardModel.js';
import { formatCurrency } from '../../shared/formatters/currency.js';
import { wasteReasonLabels } from './wasteFormatters.js';
export default function WasteInsights({ businessDate, timezone, revision }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    loadCatalogOptions('waste', controller.signal, { from: shiftDate(businessDate, -29), to: businessDate })
      .then(items => { if (!controller.signal.aborted) setState({ items }); })
      .catch(error => { if (!controller.signal.aborted) setState({ error: error.message }); });
    return () => controller.abort();
  }, [businessDate, revision]);
  const items = state.items || [];
  const sum = rows => rows.reduce((total, item) => { const value = toPaise(item.totalCost); return value == null ? null : total == null ? null : total + value; }, 0n);
  const today = items.filter(item => businessDateOf(item.createdAt, timezone) === businessDate);
  const frequent = Object.entries(items.reduce((groups, item) => { groups[item.productName] = (groups[item.productName] || 0) + item.quantity; return groups; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const reasons = Object.entries(items.reduce((groups, item) => { groups[item.reason] = (groups[item.reason] || 0) + 1; return groups; }, {})).sort((a, b) => b[1] - a[1]);
  return <section className="fl-waste-insights" aria-label="Waste insights"><div className="fl-waste-insight"><span>Today’s recorded waste</span><strong>{state.items ? `${today.length} ${today.length === 1 ? 'record' : 'records'}` : '—'}</strong><small>Store business date</small></div><div className="fl-waste-insight"><span>Last 30 days · captured cost</span><strong>{state.items && sum(items) != null ? formatCurrency(fromPaise(sum(items))) : '—'}</strong><small>From saved disposal costs</small></div><div className="fl-waste-insight"><span>Frequently wasted</span><strong>{frequent[0]?.[0] || 'None yet'}</strong><small>{frequent.length > 1 ? frequent.slice(1).map(item => item[0]).join(', ') : 'Based on recorded quantities'}</small></div><div className="fl-waste-insight"><span>Most common reason</span><strong>{reasons[0] ? wasteReasonLabels[reasons[0][0]] || reasons[0][0] : 'None yet'}</strong><small>{reasons[0] ? `${reasons[0][1]} records in 30 days` : 'Based on saved disposals'}</small></div>{state.loading && <p role="status">Loading waste insights…</p>}{state.error && <p role="alert">Waste insights unavailable. {state.error}</p>}</section>;
}
