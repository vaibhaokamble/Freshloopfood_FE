import { useState } from 'react';
import { ArrowUpRight, Check, Plus, Search } from 'lucide-react';
import ApplicationShell from '../layouts/ApplicationShell.jsx';
import { Button, IconButton } from '../../shared/components/Button.jsx';
import FormField from '../../shared/components/FormField.jsx';
import { EmptyState } from '../../shared/components/EmptyState.jsx';
import { ProductImage, CategoryCard } from '../../shared/components/images/ProductImage.jsx';
import { categories } from '../../shared/components/images/groceryIllustrations.js';
import ImageUploader from '../../shared/components/images/ImageUploader.jsx';
import { Alert, ProductCard, StatusBadge, formatPrice } from '../../shared/components/data-display/RetailComponents.jsx';
import Overlay from '../../shared/components/overlays/Overlay.jsx';
import '../../shared/styles/retail.css';

const products = [
  { name: 'Amul Taaza Milk', category: 'Dairy', pack: '500 ml', variant: 'Toned milk', price: 28, stock: 24 },
  { name: 'Britannia Bread', category: 'Bakery', pack: '400 g', variant: 'Whole wheat', price: 50, stock: 8 },
  { name: 'Mother Dairy Curd', category: 'Dairy', illustration: 'Curd', pack: '400 g', variant: 'Plain', price: 50, stock: 16 },
  { name: 'Fresh Tomatoes', category: 'Vegetables', pack: '1 kg', variant: 'Fresh', price: 40, stock: 32 },
  { name: 'Apples', category: 'Fruits', pack: '1 kg', variant: 'Royal Gala', price: 180, stock: 12 },
  { name: 'Bananas', category: 'Fruits', illustration: 'Bananas', pack: '6 pieces', variant: 'Robusta', price: 45, stock: 20 },
  { name: 'Paneer', category: 'Dairy', illustration: 'Paneer', pack: '200 g', variant: 'Fresh', price: 90, stock: 10 },
  { name: 'Eggs', category: 'Packaged Foods', illustration: 'Eggs', pack: '6 pieces', variant: 'Farm fresh', price: 54, stock: 18 },
  { name: 'Rice', category: 'Grains', pack: '1 kg', variant: 'Basmati', price: 120, stock: 40 },
];

export default function DesignSystemPreview() {
  const [role, setRole] = useState('ADMIN');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [overlay, setOverlay] = useState(null);
  const [notice, setNotice] = useState('');
  const [section, setSection] = useState('design-system');
  const [state, setState] = useState('ready');
  const shown = products.filter(product => (!category || category === product.category) && product.name.toLowerCase().includes(query.toLowerCase()));
  return <ApplicationShell preview user={{ username: 'Aarav Shah', role, store: { name: 'Fresh Market' } }} section={section}
    onNavigate={id => { setSection(id); setNotice(`Preview only: ${id} selected. Business pages are available in the signed-in application.`); }}
    onAction={action => setNotice(`Preview only: ${action.label} selected. No store data was changed.`)}
    onRecord={() => {}} onLogout={() => setNotice('Preview only. No signed-in session was changed.')}>
    <div className="fl-preview">
      <div className="fl-preview-label"><span>FRESHLOOP / DESIGN STUDIO</span><StatusBadge tone="info">Development preview</StatusBadge></div>
      <div className="fl-preview-heading"><div><h1>A fresher way to run your store.</h1><p>Familiar products. Clear actions. Everything in its place.</p></div><a href="/" className="button secondary">Open application <ArrowUpRight size={16} /></a></div>
      <div className="fl-preview-banner"><div><span className="fl-eyebrow">BUILT FOR YOUR EVERYDAY</span><h2>Less searching.<br />More serving.</h2><p>A visual foundation for your next chapter.<br />Explore the components below.</p><div className="fl-inline"><span className="fl-banner-dot" /> Module 01 · Design system & application shell</div></div><div className="fl-banner-art" aria-hidden="true"><ProductImage name="Groceries" category="Vegetables" size={160} /><ProductImage name="Milk" category="Dairy" size={160} /><ProductImage name="Bread" category="Bakery" size={160} /></div></div>
      <div className="fl-preview-tools"><p>Sample products and prices · 15 Dec 2026 · Original illustrations</p><label>Preview role <select aria-label="Preview role" value={role} onChange={event => { setRole(event.target.value); setSection('design-system'); }}><option value="ADMIN">Admin</option><option value="MANAGER">Manager</option><option value="CLERK">Cashier</option></select></label></div>
      {notice && <Alert title="Preview interaction">{notice}<button className="text-button" onClick={() => setNotice('')}>Dismiss</button></Alert>}
      <section><div className="fl-section-heading"><div><span className="fl-eyebrow">01 / VISUAL IDENTIFICATION</span><h2>Good food. Easy to find.</h2></div><button className="text-button" onClick={() => { setCategory(''); setQuery(''); }}>Show all products <ArrowUpRight size={16} /></button></div>
        <div className="fl-category-grid">{categories.map(name => <CategoryCard key={name} name={name} selected={category === name} onClick={() => setCategory(category === name ? '' : name)} />)}</div>
        <div className="fl-preview-filters"><label className="fl-preview-search"><Search size={18} /><input aria-label="Search sample products" placeholder="Find a familiar product…" value={query} onChange={event => setQuery(event.target.value)} /></label><label>Display state <select aria-label="Display state" value={state} onChange={event => setState(event.target.value)}><option value="ready">Ready</option><option value="loading">Loading</option><option value="empty">Empty</option><option value="error">Error</option></select></label></div>
        {state === 'ready' && shown.length > 0 && <div className="fl-product-grid">{shown.map(product => <ProductCard key={product.name} product={product} onSelect={product => setOverlay({ type: 'product', product })} />)}</div>}
        {state === 'loading' && <div className="fl-product-grid" role="status" aria-label="Loading sample products">{Array.from({ length: 4 }, (_, index) => <div key={index} className="fl-card-skeleton"><div /><span /><span /></div>)}</div>}
        {(state === 'empty' || (state === 'ready' && !shown.length)) && <EmptyState title={state === 'empty' ? "Your shelves are ready for a fresh start" : 'No matching products'} description={state === 'empty' ? 'Add your first product to start building your catalogue.' : 'Try a different name or select another category.'} action={<Button onClick={() => { setState('ready'); setCategory(''); setQuery(''); }}>Show sample products</Button>} />}
        {state === 'error' && <Alert tone="danger" title="We couldn’t load your products."><p>This is a preview of the error state.</p><Button variant="secondary" onClick={() => setState('ready')}>Try again</Button></Alert>}
      </section>
      <section><div className="fl-section-heading"><div><span className="fl-eyebrow">02 / AT A GLANCE</span><h2>Small details. Clearer decisions.</h2></div><StatusBadge tone="success">Sample inventory</StatusBadge></div><div className="fl-inventory-preview">{products.slice(0, 4).map(product => <div className="fl-inventory-row" key={product.name}><ProductImage name={product.name} category={product.illustration || product.category} size={48} preview /><div><strong>{product.name}</strong><small>{product.pack} · {product.variant}</small></div><b>{formatPrice(product.price)}</b><span>{product.stock} in stock</span><StatusBadge tone={product.stock < 10 ? 'warning' : 'success'}>{product.stock < 10 ? 'Running low' : 'Available'}</StatusBadge></div>)}</div></section>
      <div className="fl-preview-columns"><section className="fl-preview-panel"><span className="fl-eyebrow">03 / EVERYDAY CONTROLS</span><h2>A consistent touch.</h2><div className="fl-inline"><Button leftIcon={<Plus size={16} />} onClick={() => setNotice('Primary action selected.')}>Add product</Button><Button variant="secondary" onClick={() => setNotice('Secondary action selected.')}>Secondary</Button><Button variant="outline" onClick={() => setNotice('Outline action selected.')}>Outline</Button><Button variant="ghost" onClick={() => setOverlay({ type: 'drawer' })}>Open drawer</Button><IconButton aria-label="Confirm preview" onClick={() => setNotice('Confirmed in preview.')}><Check size={18} /></IconButton><Button variant="danger" onClick={() => setOverlay({ type: 'confirm' })}>Remove</Button><Button loading>Saving</Button><Button disabled>Unavailable</Button></div>
        <div className="fl-inline fl-status-demo">{[['success','Available'],['warning','Running low'],['danger','Expired'],['info','On the way'],['neutral','Inactive']].map(([tone,label]) => <StatusBadge key={tone} tone={tone}>{label}</StatusBadge>)}</div><FormField name="preview-name" label="Product name" placeholder="e.g. Amul Taaza Milk" required /><FormField name="preview-quantity" label="Quantity" type="number" min="0" help="Enter the number of packs." /><FormField name="preview-invalid" label="Example validation" defaultValue="" error="Enter a product name to continue." /><label className="fl-checkbox"><input type="checkbox" defaultChecked /> Show this product in the catalogue</label>
      </section><section className="fl-preview-panel"><span className="fl-eyebrow">04 / ONE PHOTO, EVERYWHERE</span><h2>Make it recognisable.</h2><ImageUploader /><p className="fl-muted">Local preview only. Photos are not uploaded or saved to your store. Use the product form to save a photo.</p><div className="fl-inline"><ProductImage name="Broken image fallback" src="data:image/png;base64,broken" category="Fruits" size={64} preview /><div><strong>Graceful by default</strong><p className="fl-muted">A broken photo uses the category illustration.</p></div></div><Alert title="Your changes are ready" tone="success">Clear feedback keeps the next step simple.</Alert></section></div>
      <footer className="fl-preview-footer"><SproutMark /> FreshLoop design system <span>Warm. Useful. Familiar.</span></footer>
    </div>
    {overlay && <Overlay title={overlay.product?.name || (overlay.type === 'confirm' ? 'Remove this preview item?' : 'A little more detail')} layout={overlay.type === 'confirm' ? 'dialog' : 'drawer'} onClose={() => setOverlay(null)}>
      {overlay.product ? <><ProductImage name={overlay.product.name} category={overlay.product.illustration || overlay.product.category} size={240} preview /><h3>{overlay.product.pack} · {overlay.product.variant}</h3><p>{formatPrice(overlay.product.price)}</p><StatusBadge tone="success">{overlay.product.stock} in stock</StatusBadge><p className="fl-muted">Sample product. The illustration represents a category, not official brand packaging.</p></> : <p>{overlay.type === 'confirm' ? 'This demonstration does not remove any store data.' : 'Drawers keep useful context beside your task. On mobile, they fill the screen.'}</p>}
      <div className="fl-inline"><Button variant="secondary" onClick={() => setOverlay(null)}>Close</Button>{overlay.type === 'confirm' && <Button variant="danger" onClick={() => { setOverlay(null); setNotice('Preview removal confirmed. No store data was changed.'); }}>Remove preview item</Button>}</div>
    </Overlay>}
  </ApplicationShell>;
}
function SproutMark() { return <span className="fl-footer-mark" aria-hidden="true">fl.</span>; }
