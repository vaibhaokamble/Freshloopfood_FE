import { useEffect, useRef, useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import Overlay from '../../shared/components/overlays/Overlay.jsx';
import { listRecords } from '../../shared/api/httpClient.js';
import { getNavigation, getQuickActions } from './workspaceNavigation.js';
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';

export default function CommandPalette({ role, onNavigate, onAction, onRecord, onClose, preview }) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState({ results: [], loading: false, errors: [] });
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(0);
  const input = useRef(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    setState({ results: [], loading: Boolean(query.trim()) && !preview, errors: [] });
    setSelected(0);
    if (!query.trim() || preview) return () => controller.abort();
    const timer = setTimeout(async () => {
      const resources = role === 'CLERK' ? ['products'] : ['products', 'suppliers'];
      const responses = await Promise.allSettled(resources.map(resource => listRecords(resource, { q: query.trim(), size: 6, page: 0, sort: 'name' }, controller.signal)));
      if (controller.signal.aborted) return;
      const results = [], errors = [];
      responses.forEach((response, index) => {
        if (response.status === 'fulfilled') results.push(...response.value.items.map(record => ({ resource: resources[index], record })));
        else errors.push(`Couldn’t search ${resources[index]}. ${response.reason.message}`);
      });
      setState({ results, errors, loading: false });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, role, preview, retry]);
  const term = query.toLowerCase().trim();
  const matches = item => item.label.toLowerCase().includes(term);
  const entries = [
    ...getNavigation(role).flatMap(group => group.items).filter(matches).map(item => ({ key: item.id, label: item.label, detail: 'Go to page', run: () => onNavigate(item.id) })),
    ...getQuickActions(role).filter(matches).map(item => ({ key: `action-${item.id}`, label: item.label, detail: 'Quick action', run: () => onAction(item) })),
    ...state.results.map(({ resource, record }) => ({ key: `${resource}-${record.id}`, label: record.name, detail: resource === 'products' ? [record.sku, record.unit].filter(Boolean).join(' · ') : 'Supplier', product: resource === 'products' ? record : null, run: () => onRecord(resource, record) })),
  ];
  const activeIndex = Math.min(selected, Math.max(0, entries.length - 1));
  useEffect(() => { document.getElementById(`fl-command-${activeIndex}`)?.scrollIntoView({ block: 'nearest' }); }, [activeIndex]);
  return <Overlay title="Search your store" layout="command" onClose={onClose}><div className="fl-command-input"><Search size={21} /><input ref={input} value={query} maxLength={100} placeholder="Products, suppliers, pages or actions…" aria-label="Search your store" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="fl-command-results" aria-activedescendant={entries.length ? `fl-command-${activeIndex}` : undefined}
    onChange={event => setQuery(event.target.value)} onKeyDown={event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setSelected(entries.length ? (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length : 0); }
      if (event.key === 'Enter' && entries[activeIndex]) { event.preventDefault(); entries[activeIndex].run(); }
    }} /></div>
    <p className="fl-muted fl-search-help">{preview ? 'Design preview: pages and actions only.' : 'Search products and suppliers. Open Purchase orders to filter orders.'}</p>
    {state.loading && <p role="status">Searching your store…</p>}
    {state.errors.length > 0 && <div role="alert" className="fl-alert">{state.errors.map(error => <p key={error}>{error}</p>)}<button className="button secondary" onClick={() => setRetry(value => value + 1)}>Try again</button></div>}
    <div id="fl-command-results" role="listbox" aria-label="Search results" className="fl-command-results">{entries.map((entry, index) => <div role="option" aria-selected={index === activeIndex} id={`fl-command-${index}`} key={entry.key} onMouseMove={() => setSelected(index)} onClick={entry.run} className={index === activeIndex ? 'is-selected' : ''}>
      {entry.product ? <ProductImage name={entry.label} size={32} /> : <ArrowUpRight size={18} />}<span><strong>{entry.label}</strong><small>{entry.detail}</small></span></div>)}</div>
    {!entries.length && !state.loading && <p role="status">No matches. Try a product name, SKU or page name.</p>}
    <footer className="fl-command-footer">↑ ↓ to browse · Enter to open · Esc to close</footer>
  </Overlay>;
}
