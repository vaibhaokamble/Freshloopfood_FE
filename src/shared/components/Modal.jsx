import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Modal({
  title,
  description,
  children,
  onClose,
  busy = false,
  eyebrow = "CATALOG",
}) {
  const dialogReference = useRef(null);
  useEffect(() => {
    const dialog = dialogReference.current;
    const previouslyFocusedElement = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      previouslyFocusedElement?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialogReference}
      className="drawer"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="drawer-content">
        <header className="drawer-header">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2 id="dialog-title">{title}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </header>
        <p className="drawer-description">{description}</p>
        {children}
      </div>
    </dialog>
  );
}
