import { useEffect, useRef, useCallback } from "react";
import { X } from "lucide-react";
import { Breadcrumb } from "./PageHeader.jsx";

export default function Modal({
  title,
  description,
  children,
  onClose,
  busy = false,
  eyebrow = "CATALOG",
  parentLabel,
  size = "default", // default, sm, lg, full
}) {
  const dialogReference = useRef(null);
  const previouslyFocusedElement = useRef(null);
  const closeRef = useRef(null);

  const handleClose = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const handleKeyDown = useCallback((event) => {
    if (event.key === "Escape" && !busy) {
      handleClose();
    }
  }, [busy, handleClose]);

  useEffect(() => {
    const dialog = dialogReference.current;
    previouslyFocusedElement.current = document.activeElement;
    dialog.showModal();
    // Focus the close button or first focusable element
    setTimeout(() => {
      closeRef.current?.focus();
    }, 0);
    return () => {
      dialog.close();
      previouslyFocusedElement.current?.focus();
    };
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <dialog
      ref={dialogReference}
      className="drawer"
      data-size={size}
      aria-labelledby="dialog-title"
      aria-describedby={description ? "dialog-description" : undefined}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="drawer-content">
        <header className="drawer-header">
          <div className="drawer-title-group">
            {parentLabel ? (
              <Breadcrumb className="drawer-location" headingId="dialog-title" items={[
                { label: parentLabel, onClick: handleClose, disabled: busy },
                { label: title },
              ]} />
            ) : (
              <>
                <span className="drawer-eyebrow">{eyebrow}</span>
                <h2 id="dialog-title" className="drawer-title">{title}</h2>
              </>
            )}
          </div>
          <button
            ref={closeRef}
            className="drawer-close icon-button"
            type="button"
            aria-label="Close dialog"
            onClick={handleClose}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </header>
        {description && (
          <p id="dialog-description" className="drawer-description">
            {description}
          </p>
        )}
        <div className="drawer-body">{children}</div>
      </div>
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  description,
  children,
  onConfirm,
  onCancel,
  busy = false,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger", // danger, primary, warning
  eyebrow = "CONFIRM",
}) {
  const variantClasses = {
    danger: "button danger",
    primary: "button primary",
    warning: "button warning",
  };

  return (
    <Modal
      title={title}
      description={description}
      eyebrow={eyebrow}
      busy={busy}
      onClose={onCancel}
    >
      {children}
      <div className="drawer-footer">
        <button
          className="button secondary"
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          {cancelLabel}
        </button>
        <button
          className={variantClasses[variant]}
          type="button"
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
