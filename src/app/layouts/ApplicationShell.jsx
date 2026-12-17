import { useEffect, useState } from 'react';
import { House, ShoppingBasket, Boxes, Package, ClipboardList, PackagePlus, Truck, RotateCcw, Clock3, Leaf, Users, Sprout, PanelLeftClose, PanelLeftOpen, Search, Plus, LogOut, Menu, ChevronRight, Store, ArrowUpRight } from 'lucide-react';
import { getNavigation, getQuickActions } from '../navigation/workspaceNavigation.js';
import { roleLabels } from '../../features/auth/accessApi.js';
import Overlay from '../../shared/components/overlays/Overlay.jsx';
import CommandPalette from '../navigation/CommandPalette.jsx';

export const navigationIcons = { home: House, sales: ShoppingBasket, inventory: Boxes, products: Package, orders: ClipboardList, receiving: PackagePlus, suppliers: Truck, returns: RotateCcw, risk: Clock3, waste: Leaf, team: Users };
export default function ApplicationShell({ user, section, onNavigate, onAction, onRecord, onLogout, children, preview = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const [overlay, setOverlay] = useState(null);
  const groups = getNavigation(user.role);
  const pages = groups.flatMap(group => group.items);
  const activeGroup = groups.find(group => group.items.some(item => item.id === section));
  const active = pages.find(item => item.id === section);
  const actions = getQuickActions(user.role);
  useEffect(() => {
    const shortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault(); setOverlay('search');
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  function go(id) { setOverlay(null); onNavigate(id); }
  function act(action) { setOverlay(null); onAction(action); }
  const nav = <nav aria-label="Main navigation">{groups.map(group => <section className="fl-nav-group" key={group.label}>
    <h2>{group.label}</h2>{group.items.map(item => { const Icon = navigationIcons[item.icon]; return <button key={item.id}
      className={`fl-nav-link ${section === item.id ? 'is-active' : ''}`} title={collapsed ? item.label : undefined}
      aria-label={item.label} aria-current={section === item.id ? 'page' : undefined} onClick={() => go(item.id)}>
      <Icon size={20} /><span>{item.label}</span>{section === item.id && <i />}</button>; })}
  </section>)}</nav>;
  const mobilePages = ['dashboard', 'inventory', 'sales', 'purchase-orders'].map(id => pages.find(page => page.id === id)).filter(Boolean);
  return <div className={`fl-shell ${collapsed ? 'fl-collapsed' : ''}`}>
    <a className="fl-skip" href="#workspace-content">Skip to workspace</a>
    <aside className="fl-sidebar">
      <button className="fl-brand" aria-label="FreshLoop home" onClick={() => go(user.role === 'CLERK' ? 'sales' : 'dashboard')}><span><Sprout size={26} /></span><strong>FreshLoop<small>YOUR EVERYDAY, SIMPLIFIED</small></strong></button>
      <div className="fl-store"><Store size={20} /><div><strong>{user.store.name}</strong><small>Store workspace</small></div></div>
      {nav}
      <div className="fl-sidebar-foot"><span className="fl-avatar">{user.username.slice(0, 2).toUpperCase()}</span><div><strong>{user.username}</strong><small>{roleLabels[user.role]}</small></div>
        <button className="fl-icon" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(value => !value)}>{collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button></div>
    </aside>
    <div className="fl-workspace">
      <header className="fl-header"><div className="fl-location"><span>{activeGroup?.label || 'Design studio'}</span><ChevronRight size={14} /><strong>{active?.label || 'Design system'}</strong></div>
        <button className="fl-search-trigger" aria-label="Search your store" aria-keyshortcuts="Control+k Meta+k" onClick={() => setOverlay('search')}><Search size={18} /><span>Search your store</span><kbd>Ctrl K</kbd></button>
        <div className="fl-header-actions"><button className="fl-create" aria-label="Quick create" onClick={() => setOverlay('quick')}><Plus size={18} /><span>Quick create</span></button>
        <button className="fl-avatar fl-profile" aria-label={`Account: ${user.username}`} onClick={() => setOverlay('profile')}>{user.username.slice(0, 2).toUpperCase()}</button></div>
      </header>
      <main id="workspace-content" tabIndex={-1}>{children}</main>
    </div>
    <nav className="fl-mobile-nav" aria-label="Mobile navigation">{mobilePages.map(item => { const Icon = navigationIcons[item.icon]; return <button key={item.id} className={item.id === 'sales' ? 'fl-mobile-sale' : ''} aria-current={section === item.id ? 'page' : undefined} onClick={() => go(item.id)}><Icon size={21} /><span>{({ dashboard: 'Home', inventory: 'Stock', sales: 'New sale', 'purchase-orders': 'Orders' })[item.id]}</span></button>; })}<button onClick={() => setOverlay('navigation')}><Menu size={21} /><span>More</span></button></nav>
    {overlay === 'navigation' && <Overlay title="Your workspace" layout="sheet" onClose={() => setOverlay(null)}>{nav}</Overlay>}
    {overlay === 'quick' && <Overlay title="What would you like to do?" onClose={() => setOverlay(null)}><p className="fl-muted">Start a daily task in one step.</p><div className="fl-quick-grid">{actions.map(action => { const Icon = navigationIcons[action.icon]; return <button key={action.id} onClick={() => act(action)}><Icon size={23} /><span>{action.label}</span><ArrowUpRight size={16} /></button>; })}</div></Overlay>}
    {overlay === 'search' && <CommandPalette role={user.role} onNavigate={go} onAction={act} onRecord={(resource, record) => { setOverlay(null); onRecord(resource, record); }} onClose={() => setOverlay(null)} preview={preview} />}
    {overlay === 'profile' && <Overlay title="Your account" onClose={() => setOverlay(null)}><div className="fl-account"><span className="fl-avatar">{user.username.slice(0, 2).toUpperCase()}</span><div><strong>{user.username}</strong><p>{roleLabels[user.role]} · {user.store.name}</p></div></div><p className="fl-muted">{new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())}</p><button className="button secondary" onClick={() => { setOverlay(null); onLogout(); }}><LogOut size={18} /> Sign out</button></Overlay>}
  </div>;
}
