import { ProductImage } from '../images/ProductImage.jsx';

export const formatPrice = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
export function StatusBadge({ children, tone = 'neutral' }) { return <span className={`fl-badge fl-badge-${tone}`}><i />{children}</span>; }
export function ProductCard({ product, onSelect }) {
  return <button className="fl-product-card" onClick={() => onSelect(product)}><div className="fl-card-image"><ProductImage src={product.imageUrl} name={product.name} category={product.illustration || product.category} size={160} /></div><div className="fl-card-copy"><small>{product.category}</small><strong>{product.name}</strong><span>{product.pack} · {product.variant}</span><div><b>{formatPrice(product.price)}</b><span className="fl-card-plus" aria-hidden="true">+</span></div></div></button>;
}
export function Alert({ title, children, tone = 'info' }) { return <div className={`fl-alert fl-alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}><strong>{title}</strong><div>{children}</div></div>; }
