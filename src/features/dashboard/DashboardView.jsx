import { useState } from 'react';
import { ArrowUpRight, ShoppingBasket, PackagePlus, Package, ClipboardList, Leaf, RefreshCw, Clock3, CircleAlert, Check, ArrowRight, Boxes } from 'lucide-react';
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import { StatusBadge } from '../../shared/components/data-display/RetailComponents.jsx';
import { getQuickActions } from '../../app/navigation/workspaceNavigation.js';
import { formatBusinessDate } from '../inventory/formatters.js';
import { formatAnalysisTime } from '../risk/riskFormatters.js';
import { expiringBatches, inventoryValue, recentActivity, reorderSuggestions, salesTrend } from './dashboardModel.js';
import './dashboard.css';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const money = value => value == null ? 'Unavailable' : currency.format(value);
const actionIcons = { sale: ShoppingBasket, receive: PackagePlus, order: ClipboardList, product: Package, waste: Leaf };
function SectionHeading({ title, description, action, onClick }) {
  return <div className="fl-home-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <button className="text-button" onClick={onClick}>{action}<ArrowUpRight size={16} aria-hidden="true" /></button>}</div>;
}
function PanelState({ panel, label, empty, onRetry, children }) {
  if (panel?.error) return <div className="fl-home-message is-error" role="alert"><CircleAlert size={20} /><div><strong>Couldn’t load {label.toLowerCase()}.</strong><p>{panel.error}</p><button className="text-button" onClick={onRetry}>Try again</button></div></div>;
  if (!panel?.data) return <div className="fl-home-message" role="status"><span className="fl-home-loading" /><span>Loading {label.toLowerCase()}…</span></div>;
  if (!panel.data.length) return <div className="fl-home-message"><Check size={20} /><p>{empty}</p></div>;
  return children;
}
function Metric({ icon: Icon, title, value, description, onClick, featured = false }) {
  return <button className={`fl-home-metric ${featured ? 'is-featured' : ''}`} onClick={onClick}><span><Icon size={20} aria-hidden="true" />{title}<ArrowUpRight size={16} aria-hidden="true" /></span><strong>{value}</strong><small>{description}</small></button>;
}
function ProductIdentity({ item, size = 48 }) {
  return <div className="fl-home-product"><ProductImage src={item.imageUrl} category={item.category} name={item.productName} size={size} /><div><strong>{item.productName}</strong><small>{[item.sku, item.unit].filter(Boolean).join(' · ')}</small></div></div>;
}
function SalesChart({ records, summary }) {
  let days;
  try { days = salesTrend(records, summary.businessDate, summary.timezone); }
  catch (error) { return <p role="alert" className="fl-home-message is-error">{error.message}</p>; }
  const max = Math.max(...days.map(day => Number(day.value)), 1);
  const selectedInitial = days.length - 1;
  return <SalesBars days={days} max={max} selectedInitial={selectedInitial} />;
}
function SalesBars({ days, max, selectedInitial }) {
  const [selected, setSelected] = useState(selectedInitial);
  const day = days[selected];
  return <>
    <div className="fl-home-chart-value" aria-live="polite"><strong>{money(day.value)}</strong><span>{formatBusinessDate(day.date)} · {day.count} {day.count === 1 ? 'sale' : 'sales'}</span></div>
    <div className="fl-home-chart" aria-label="Daily sales for the last seven business days">
      {days.map((day, index) => <button key={day.date} className={selected === index ? 'is-selected' : ''} aria-pressed={selected === index}
        aria-label={`${formatBusinessDate(day.date)}: ${money(day.value)}, ${day.count} sales`} onClick={() => setSelected(index)}>
        <span className="fl-home-bar-track"><span style={{ height: `${Number(day.value) / max * 100}%` }} /></span>
        <span>{new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T00:00:00Z`))}</span>
        <small>{day.date.slice(8)}</small>
      </button>)}
    </div>
    <details className="fl-home-chart-table"><summary>View daily amounts</summary><table><caption>Saved sales by business date</caption><thead><tr><th scope="col">Date</th><th scope="col">Sales</th><th scope="col">Value</th></tr></thead><tbody>{days.map(day => <tr key={day.date}><th scope="row">{formatBusinessDate(day.date)}</th><td>{day.count}</td><td>{money(day.value)}</td></tr>)}</tbody></table></details>
  </>;
}
function WasteDates({ appliedDates, onDates, today, loading }) {
  const [dates, setDates] = useState(appliedDates);
  const [error, setError] = useState('');
  return <form className="fl-home-dates" onSubmit={event => {
    event.preventDefault();
    const to = dates.to || today;
    const span = dates.from ? (Date.parse(to) - Date.parse(dates.from)) / 86400000 : 30;
    if (span < 0 || span > 365 || to > today) { setError('Choose up to 366 days, ending no later than the store’s business date.'); return; }
    setError(''); onDates(dates);
  }}>
    <label>Waste from<input type="date" value={dates.from} max={dates.to || today} onChange={event => setDates({ ...dates, from: event.target.value })} /></label>
    <label>Waste to<input type="date" value={dates.to} min={dates.from || undefined} max={today} onChange={event => setDates({ ...dates, to: event.target.value })} /></label>
    <button className="button secondary" disabled={loading}>Apply dates</button>
    {(dates.from || dates.to) && <button className="text-button" type="button" onClick={() => { setDates({ from: '', to: '' }); setError(''); onDates({ from: '', to: '' }); }}>Clear</button>}
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function DashboardView({ user, summary, panels = {}, loading, error, onRefresh, onNavigate, onAction, onDetail, onDates, appliedDates = { from: '', to: '' } }) {
  const [attentionTab, setAttentionTab] = useState('expiry');
  const batches = panels.batches?.data;
  const expiring = summary && batches ? expiringBatches(batches, summary.businessDate) : [];
  const reorder = reorderSuggestions(panels.alerts?.data || [], batches, panels.orders?.data);
  const activities = recentActivity(panels.sales?.data || [], panels.waste?.data || []);
  const run = summary?.lastAnalysis?.lastSuccessfulRun;
  const stale = summary?.exposureFreshness === 'STALE';
  const actions = getQuickActions(user.role).filter(action => actionIcons[action.id]);
  return <div className="fl-home">
    <header className="fl-home-intro"><div><span className="fl-eyebrow">YOUR DAILY WORKSPACE</span><h1>Hello, {user.username}.</h1><p>Let’s take care of {user.store.name}.</p></div><div className="fl-home-date"><span>{summary ? formatBusinessDate(summary.businessDate) : 'Store overview'}<small>{summary?.timezone || 'Your store’s business date'}</small></span><button className="fl-icon" aria-label="Refresh dashboard" onClick={onRefresh} disabled={loading}><RefreshCw size={18} /></button></div></header>
    <nav className="fl-home-actions" aria-label="Daily quick actions">{actions.map(action => { const Icon = actionIcons[action.id]; return <button key={action.id} className={action.id === 'sale' ? 'is-primary' : ''} onClick={() => onAction(action)}><Icon size={19} aria-hidden="true" />{action.label}</button>; })}</nav>
    {error && <div className="fl-home-message is-error" role="alert"><CircleAlert size={24} /><div><strong>Your store overview is unavailable.</strong><p>{error}</p><button className="button secondary" onClick={onRefresh}>Try again</button>{(appliedDates.from || appliedDates.to) && <button className="text-button" onClick={() => onDates({ from: '', to: '' })}>Reset waste dates</button>}</div></div>}
    {loading && <div className="fl-home-skeleton" role="status" aria-label="Loading store overview">{[0, 1, 2, 3].map(key => <div key={key}><span /><span /></div>)}</div>}
    {summary && <>
      <section className="fl-home-metrics" aria-label="Business overview">
        <Metric icon={ShoppingBasket} title="Today’s sales" value={money(summary.todaySalesValue)} description="Recorded selling prices" featured onClick={() => onNavigate('sales')} />
        <Metric icon={Boxes} title="Inventory value" value={batches ? money(inventoryValue(batches)) : panels.batches?.error ? 'Unavailable' : 'Loading…'} description="On-hand cost · includes blocked & expired" onClick={() => onNavigate('inventory')} />
        <Metric icon={Clock3} title="Near-expiry batches" value={summary.nearExpiryBatches} description={`${summary.saleableBatches} saleable batches · store expiry window`} onClick={() => onNavigate('inventory')} />
        <Metric icon={PackagePlus} title="Pending deliveries" value={summary.openPurchaseOrders} description={`${summary.partiallyReceivedPurchaseOrders} partly received orders`} onClick={() => onNavigate('purchase-orders')} />
      </section>
      <div className="fl-home-main-grid">
        <section className="fl-home-panel fl-home-attention">
          <SectionHeading title="A little attention today" description="Check these products before your next sale or order." action="All alerts" onClick={() => onNavigate('risk')} />
          <div className="fl-home-alert-summary"><CircleAlert size={18} /><span><strong>{summary.unresolvedAlerts}</strong> unresolved alerts</span><span><strong>{summary.activeProducts}</strong> active products</span></div>
          <div className="fl-home-tabs" role="group" aria-label="Products requiring attention"><button aria-pressed={attentionTab === 'expiry'} onClick={() => setAttentionTab('expiry')}>Expiry checks {batches && <span>{expiring.length}</span>}</button><button aria-pressed={attentionTab === 'stock'} onClick={() => setAttentionTab('stock')}>Low stock {panels.alerts?.data && <span>{reorder.length}</span>}</button></div>
          {attentionTab === 'expiry' ? <>
            <p className="fl-home-caption">Expiry reached or due within 7 days · earliest first</p>
            <PanelState panel={panels.batches?.data ? { data: expiring } : panels.batches} label="Expiry checks" empty="No stocked batches reach expiry within the next 7 days." onRetry={onRefresh}>
              <div className="fl-home-product-list">{expiring.slice(0, 4).map(batch => <article key={batch.id} className="fl-home-alert-row"><ProductIdentity item={batch} size={64} /><div className="fl-home-alert-detail"><StatusBadge tone={batch.expiresOn <= summary.businessDate ? 'danger' : 'warning'}>{batch.expiresOn <= summary.businessDate ? 'Expiry reached' : `Expires ${formatBusinessDate(batch.expiresOn)}`}</StatusBadge><p>{batch.availableQuantity} {batch.unit} left · Batch {batch.batchCode}</p><small>{batch.expiresOn <= summary.businessDate ? 'Not eligible for sale. Review this stock.' : batch.eligibility !== 'ELIGIBLE' ? 'Not currently eligible for sale. Review this batch.' : 'Prioritize this batch while it is eligible for sale.'}</small></div><button className="fl-home-row-action" onClick={() => onDetail({ kind: 'batch', id: batch.id })} aria-label={`Review batch ${batch.batchCode} of ${batch.productName}`}>Review<ArrowRight size={16} /></button></article>)}</div>
            </PanelState>
            {expiring.length > 4 && <p className="fl-home-caption">Showing 4 of {expiring.length} batches. <button className="text-button" onClick={() => onNavigate('inventory')}>View inventory</button></p>}
          </> : <>
            <p className="fl-home-caption">Open low-stock alerts · one alert per product</p>
            <PanelState panel={panels.alerts?.data ? { data: reorder } : panels.alerts} label="Low-stock alerts" empty="No open low-stock alerts to review right now." onRetry={onRefresh}>
              <div className="fl-home-product-list">{reorder.slice(0, 4).map(item => <article key={item.id} className="fl-home-alert-row"><ProductIdentity item={item} size={64} /><div className="fl-home-alert-detail"><StatusBadge tone="warning">Running low</StatusBadge><p>Alert batch: {item.quantity} {item.unit || 'units'} · {item.batchCode}</p><small>{item.outstanding == null ? 'Open-order quantity unavailable until orders load.' : `${item.outstanding} already ordered`}</small></div><button className="fl-home-row-action" onClick={() => onNavigate('purchase-orders', { batchId: item.batchId })} aria-label={`Create draft order for ${item.productName}`}>Reorder<ArrowRight size={16} /></button></article>)}</div>
            </PanelState>
            {reorder.length > 4 && <p className="fl-home-caption">Showing 4 of {reorder.length} products. <button className="text-button" onClick={() => onNavigate('risk')}>View all alerts</button></p>}
          </>}
        </section>
        <section className="fl-home-panel fl-home-sales"><SectionHeading title="Your week in sales" description="Last 7 business days · today is still in progress" action="History" onClick={() => onNavigate('sales')} />
          {panels.sales?.error ? <PanelState panel={panels.sales} label="Sales trend" onRetry={onRefresh} /> : panels.sales?.data ? <><SalesChart records={panels.sales.data} summary={summary} />{!panels.sales.data.length && <p className="fl-home-caption">No sales recorded in the last 7 days.</p>}</> : <PanelState label="Sales trend" onRetry={onRefresh} />}
          <div className="fl-home-sales-foot"><ShoppingBasket size={18} /><span>Based on saved sales, in your store’s timezone.</span></div>
        </section>
      </div>
      <div className="fl-home-secondary-grid">
        <section className="fl-home-panel"><SectionHeading title="On the way" description={`${summary.outstandingPurchaseOrderQuantity} units still expected across open orders`} action="All orders" onClick={() => onNavigate('purchase-orders')} />
          <PanelState panel={panels.orders} label="Pending deliveries" empty="You’re all caught up. No orders are awaiting delivery." onRetry={onRefresh}>
            <div className="fl-home-orders">{panels.orders?.data?.slice(0, 4).map(order => <button key={order.id} className="fl-home-order" onClick={() => onDetail({ kind: 'order', id: order.id })}><span className="fl-home-order-icon"><PackagePlus size={22} /></span><span><strong>{order.supplierName}</strong><small>{order.reference} · {order.productName}</small><small>{order.remainingQuantity} {order.unit} remaining</small></span><span><StatusBadge tone={order.status === 'PARTIALLY_RECEIVED' ? 'warning' : 'info'}>{order.status === 'PARTIALLY_RECEIVED' ? 'Partly received' : 'Awaiting delivery'}</StatusBadge><ArrowUpRight size={16} /></span></button>)}</div>
          </PanelState>
          {(panels.orders?.data?.length || 0) > 4 && <p className="fl-home-caption">Showing the latest 4 of {panels.orders.data.length} open orders.</p>}
        </section>
        <section className="fl-home-panel fl-home-risk"><SectionHeading title="Protect your stock" description="Latest saved risk analysis" /><span className="fl-home-caption">RETAIL VALUE AT RISK</span><strong className="fl-home-risk-value">{money(summary.retailExposure)}</strong><p>{run ? `Snapshot saved ${formatAnalysisTime(run.completedAt, summary.timezone)}` : 'Run an analysis in Expiry & risk to see your estimate.'}</p>
          {stale && <div className="fl-home-risk-notice"><CircleAlert size={18} />This estimate is stale. Stock or the business date has changed.</div>}
          {summary.lastAnalysis?.analysisState === 'FAILED' && <div className="fl-home-risk-notice">The latest analysis failed. Any displayed value is from the last successful run.</div>}
          {summary.retailExposure == null && run && <p>No eligible batch has a calculated exposure in this snapshot.</p>}
          <button className="button secondary" onClick={() => onNavigate('risk')}>Review expiry & risk<ArrowUpRight size={17} /></button>
        </section>
      </div>
      <div className="fl-home-secondary-grid">
        <section className="fl-home-panel"><SectionHeading title="Recent activity" description="Sales and waste recorded in the last 7 business days" />
          {['sales', 'waste'].filter(key => panels[key]?.error).map(key => <p key={key} className="fl-home-caption" role="alert">{key === 'sales' ? 'Sales' : 'Waste'} activity unavailable. <button className="text-button" onClick={onRefresh}>Retry</button></p>)}
          {(!panels.sales || !panels.waste) && <p className="fl-home-caption" role="status">Loading recent activity…</p>}
          {panels.sales?.data && panels.waste?.data && !activities.length && <div className="fl-home-message"><Leaf size={24} /><p>No sales or waste recorded in the last 7 days.</p></div>}
          <ol className="fl-home-activity">{activities.map(item => <li key={`${item.kind}-${item.id}`}><button onClick={() => onDetail({ kind: item.kind, id: item.id })}><span className={`fl-home-activity-icon is-${item.kind}`}>{item.kind === 'sale' ? <ShoppingBasket size={18} /> : <Leaf size={18} />}</span><span><strong>{item.kind === 'sale' ? 'Sale recorded' : 'Waste recorded'} · {item.productName}</strong><small>{item.quantity} {item.unit} · {formatAnalysisTime(item.createdAt, summary.timezone)}</small></span><b>{money(item.value)}</b><ArrowUpRight size={16} /></button></li>)}</ol>
        </section>
        <section className="fl-home-panel"><SectionHeading title="Waste insights" description="Cost captured when stock was disposed of" action="History" onClick={() => onNavigate('waste')} /><strong className="fl-home-waste-value">{money(summary.wasteCostValue)}</strong><p className="fl-home-caption">{formatBusinessDate(summary.wasteDateFrom)} – {formatBusinessDate(summary.wasteDateTo)}</p><WasteDates key={`${appliedDates.from}-${appliedDates.to}`} appliedDates={appliedDates} onDates={onDates} today={summary.businessDate} loading={loading} /></section>
      </div>
      <p className="fl-home-footnote">Figures reflect the last refresh. Review current availability before moving stock.</p>
    </>}
  </div>;
}
