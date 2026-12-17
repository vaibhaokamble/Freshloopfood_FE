import { useEffect, useState } from 'react';
import { getDashboard, loadDashboardPanels } from './dashboardApi.js';
import DashboardView from './DashboardView.jsx';
import BatchDetail from '../inventory/BatchDetail.jsx';
import PurchaseOrderDetail from '../purchasing/PurchaseOrderDetail.jsx';
import SaleDetail from '../sales/SaleDetail.jsx';
import WasteDetail from '../waste/WasteDetail.jsx';

export default function DashboardPage({ user, onNavigate, onAction }) {
  const [summary, setSummary] = useState(null);
  const [panels, setPanels] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [dates, setDates] = useState({ from: '', to: '' });
  const [detail, setDetail] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setSummary(null); setPanels({});
    getDashboard(dates, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setSummary(result); setLoading(false);
      return loadDashboardPanels(result, controller.signal, (key, value) => setPanels(previous => ({ ...previous, [key]: value })));
    }).catch(cause => {
      if (!controller.signal.aborted) { setError(cause.message); setLoading(false); }
    });
    return () => controller.abort();
  }, [dates, revision]);
  const refresh = () => setRevision(value => value + 1);
  return <>
    <DashboardView user={user} summary={summary} panels={panels} loading={loading} error={error}
      onRefresh={refresh} onNavigate={onNavigate} onAction={onAction} onDetail={setDetail}
      onDates={setDates} appliedDates={dates} />
    {detail?.kind === 'batch' && <BatchDetail parentLabel="My Store" batchId={detail.id} canManage={false} onClose={() => setDetail(null)} />}
    {detail?.kind === 'order' && <PurchaseOrderDetail orderId={detail.id} onClose={() => { setDetail(null); refresh(); }} onChanged={refresh} />}
    {detail?.kind === 'sale' && <SaleDetail saleId={detail.id} onClose={() => setDetail(null)} />}
    {detail?.kind === 'waste' && <WasteDetail wasteId={detail.id} timezone={summary?.timezone} onClose={() => setDetail(null)} />}
  </>;
}
