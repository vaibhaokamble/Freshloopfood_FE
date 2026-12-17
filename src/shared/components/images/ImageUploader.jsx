import { useEffect, useId, useRef, useState } from 'react';
import { Camera, Upload, Trash2 } from 'lucide-react';
import { ProductImage } from './ProductImage.jsx';
import { compressImage } from './imageUpload.js';

export default function ImageUploader({ onChange, name = 'Product photo', initialUrl = '' }) {
  const id = useId();
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  useEffect(() => () => { if (url.startsWith('blob:')) URL.revokeObjectURL(url); }, [url]);
  async function choose(file) {
    if (!file) return;
    const request = ++generation.current;
    setError(''); setBusy(true);
    try {
      const blob = await compressImage(file);
      if (generation.current !== request) return;
      setUrl(URL.createObjectURL(blob)); onChange?.(blob);
    } catch (failure) { if (generation.current === request) setError(failure.message || 'Couldn’t read this photograph. Try another image.'); }
    finally { if (generation.current === request) setBusy(false); }
  }
  const handleInput = event => { choose(event.target.files?.[0]); event.target.value = ''; };
  return <div className={`fl-upload ${dragging ? 'is-dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files?.[0]); }} aria-busy={busy}>
    <ProductImage src={url} name={name} size={80} preview />
    <div><strong>{url ? 'Your photograph is ready' : 'Give your product a familiar face'}</strong><p>Drop a photo here, browse files or use your camera.</p>
      <div className="fl-inline"><label className="button secondary fl-file-label"><Upload size={16} />{url ? 'Replace photo' : 'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleInput} aria-describedby={`${id}-help`} /></label>
      <label className="button secondary fl-file-label"><Camera size={16} />Camera<input type="file" accept="image/*" capture="environment" onChange={handleInput} aria-describedby={`${id}-help`} /></label>
      {url && <button type="button" className="button ghost" aria-label="Remove photo" onClick={() => { generation.current++; setBusy(false); setUrl(''); setError(''); onChange?.(null); }}><Trash2 size={16} /></button>}</div>
      <small id={`${id}-help`}>JPG, PNG or WebP · up to 10 MB · resized to 1200 px</small>
      {busy && <p role="status">Preparing your photograph…</p>}{error && <p role="alert" className="fl-error">{error}</p>}
    </div>
  </div>;
}
