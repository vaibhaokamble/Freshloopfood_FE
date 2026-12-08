import { ChevronRight } from "lucide-react";

export function Breadcrumb({ items, headingId, className = "" }) {
  return (
    <nav className={`breadcrumb ${className}`} aria-label="Breadcrumb">
      <ol className="breadcrumb-list">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={index} className="breadcrumb-item">
              {current && headingId ? (
                <h2 id={headingId} className="drawer-title" aria-current="page">{item.label}</h2>
              ) : !current && item.onClick ? (
                <button type="button" className="breadcrumb-link" disabled={item.disabled} onClick={item.onClick}>{item.label}</button>
              ) : (
                <span className="breadcrumb-current" title={item.label} aria-current={current ? "page" : undefined}>{item.label}</span>
              )}
              {!current && <ChevronRight size={14} className="breadcrumb-separator" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = "",
}) {
  return (
    <header className={`page-header ${className}`}>
      <div className="page-header-content">
        {eyebrow && <span className="page-header-eyebrow">{eyebrow}</span>}
        <h1 className="page-header-title">{title}</h1>
        {description && <p className="page-header-description">{description}</p>}
      </div>
      {actions && (
        <div className="page-header-actions">
          {actions}
        </div>
      )}
    </header>
  );
}
