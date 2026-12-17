import { useEffect, useState } from 'react';
import Overlay from '../overlays/Overlay.jsx';
import { groceryIllustration } from './groceryIllustrations.js';

export function ProductImage({ src, name, category, size = 48, preview = false }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => { setFailed(false); setLoaded(false); }, [src, category]);
  const fallback = !src || failed;
  const image = <span className={`fl-product-image ${!loaded ? 'is-loading' : ''}`} style={{ '--image-size': `${size}px` }}>
    <img src={fallback ? groceryIllustration(category) : src} alt={fallback ? `${name || category || 'Product'} illustration` : name || 'Product'} loading="lazy" onLoad={() => setLoaded(true)} onError={() => { setFailed(true); setLoaded(false); }} />
  </span>;
  return <>{preview ? <button type="button" className="fl-image-button" onClick={() => setExpanded(true)} aria-label={`Enlarge image of ${name}`}>{image}</button> : image}
    {expanded && <Overlay title={name || 'Product image'} onClose={() => setExpanded(false)}><div className="fl-image-detail"><ProductImage src={fallback ? undefined : src} category={category} name={name} size={240} /><p>{fallback ? 'Original category illustration. Add a photograph to identify the exact product.' : name}</p></div></Overlay>}
  </>;
}
export function CategoryCard({ name, selected = false, onClick }) {
  return <button className={`fl-category-card ${selected ? 'is-selected' : ''}`} aria-pressed={selected} onClick={onClick}><ProductImage name={name} category={name} size={64} /><span>{name}</span></button>;
}
