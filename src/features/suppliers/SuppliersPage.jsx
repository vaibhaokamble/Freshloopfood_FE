import { useState } from 'react';
import { LayoutGrid, List, Search, Plus, RefreshCw, ChevronLeft, ChevronRight, ArrowUpRight, Truck } from 'lucide-react';
import { useCatalog, useDebouncedValue } from '../../shared/hooks/useCatalog.js';
import { StatusBadge } from '../../shared/components/data-display/RetailComponents.jsx';
import './suppliers.css';
const initials = name => name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
export default function SuppliersPage({ isAdmin, onAdd, onOpen, revision }) {
  const [view, setView] = useState('grid');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [reload, setReload] = useState(0);
  const search = useDebouncedValue(query);
  const { data, loading, error } = useCatalog('suppliers', { q: search, page, size: 12, sort: 'name' }, `${revision}-${reload}`);
  const suppliers = data?.items || [];
  return <div className="fl-suppliers">
    <header className="fl-suppliers-intro"><div><span className="fl-eyebrow">DELIVERY PARTNERS</span><h1>People behind your products.</h1><p>Find contacts and check each supplier’s orders in one place.</p></div>{isAdmin && <button className="button primary" onClick={onAdd}><Plus size={18} />Add supplier</button>}</header>
    <div className="fl-suppliers-toolbar"><label className="fl-suppliers-search"><Search size={18} /><input aria-label="Search suppliers" placeholder="Search supplier name…" value={query} maxLength={100} onChange={event => { setQuery(event.target.value); setPage(0); }} /></label><div role="group" aria-label="Directory view" className="fl-suppliers-views"><button aria-label="Card view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={18} /></button><button aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={18} /></button></div></div>
    <div className="fl-suppliers-count"><strong>{data?.totalElements ?? '—'}</strong> {data?.totalElements === 1 ? 'supplier' : 'suppliers'}<button className="text-button" onClick={() => setReload(value => value + 1)} disabled={loading}><RefreshCw size={15} />Refresh</button></div>
    {loading && <div className="fl-suppliers-state" role="status">Loading suppliers…</div>}
    {error && <div className="fl-suppliers-state" role="alert"><p>Couldn’t load suppliers. {error.message}</p><button className="button secondary" onClick={() => setReload(value => value + 1)}>Try again</button></div>}
    {!loading && !error && !suppliers.length && <div className="fl-suppliers-state"><Truck size={36} /><h2>{query ? 'No suppliers found' : 'Add your first supplier'}</h2><p>{query ? 'Try a different name.' : 'Save a delivery partner to start ordering and receiving stock.'}</p>{query ? <button className="button secondary" onClick={() => { setQuery(''); setPage(0); }}>Clear search</button> : isAdmin && <button className="button primary" onClick={onAdd}>Add supplier</button>}</div>}
    {!loading && !error && suppliers.length > 0 && <div className={view === 'grid' ? 'fl-suppliers-grid' : 'fl-suppliers-list'}>{suppliers.map(supplier => <article className="fl-suppliers-card" key={supplier.id}><div className="fl-suppliers-logo" aria-label={`${supplier.name} initials`}>{initials(supplier.name)}</div><div className="fl-suppliers-card-copy"><div className="fl-suppliers-card-head"><h2>{supplier.name}</h2><StatusBadge tone={supplier.active ? 'success' : 'neutral'}>{supplier.active ? 'Active' : 'Inactive'}</StatusBadge></div><p>{supplier.contactName || 'Contact name not provided'}</p><div className="fl-suppliers-contact">{supplier.email && <a href={`mailto:${supplier.email}`}>{supplier.email}</a>}{supplier.phone && <a href={`tel:${supplier.phone}`}>{supplier.phone}</a>}{!supplier.email && !supplier.phone && <span>No contact details saved</span>}</div></div><button className="fl-suppliers-open" onClick={() => onOpen(supplier.id)} aria-label={`View ${supplier.name}`}>View details<ArrowUpRight size={16} /></button></article>)}</div>}
    {data && data.totalPages > 1 && <nav className="fl-suppliers-pagination" aria-label="Supplier pages"><span>Page {page + 1} of {data.totalPages}</span><button aria-label="Previous page" disabled={loading || page === 0} onClick={() => setPage(value => value - 1)}><ChevronLeft size={18} /></button><button aria-label="Next page" disabled={loading || page + 1 >= data.totalPages} onClick={() => setPage(value => value + 1)}><ChevronRight size={18} /></button></nav>}
    <p className="fl-suppliers-note">Initials stand in for logos until the supplier API supports images.</p>
  </div>;
}
