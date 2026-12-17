import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export default function Overlay({ title, children, onClose, layout = 'dialog' }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    return () => { dialog.close(); if (previous?.isConnected) previous.focus(); };
  }, []);
  return <dialog ref={ref} className={`fl-overlay fl-overlay-${layout}`} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    } }}>
    <header><h2 id={titleId}>{title}</h2><button className="fl-icon" aria-label="Close" onClick={onClose}><X size={20} /></button></header>
    <div className="fl-overlay-body">{children}</div>
  </dialog>;
}
