import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown, Check, X, Search } from "lucide-react";

export function Dropdown({
  options = [],
  value,
  onChange,
  placeholder = "Select…",
  disabled = false,
  searchable = false,
  className = "",
  "aria-label": ariaLabel,
  name,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionsRef = useRef([]);

  const filteredOptions = searchable && searchQuery
    ? options.filter(opt =>
        opt.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (opt.description && opt.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : options;

  const selectedOption = options.find(opt => opt.value === value);

  const handleKeyDown = useCallback((event) => {
    if (!isOpen) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setIsOpen(true);
        setFocusedIndex(0);
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, filteredOptions.length - 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, 0));
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (focusedIndex >= 0 && filteredOptions[focusedIndex]) {
          onChange?.(filteredOptions[focusedIndex].value);
          setIsOpen(false);
        }
        break;
      case "Escape":
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        break;
      case "Tab":
        setIsOpen(false);
        break;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
          // Type to search
          setSearchQuery(prev => prev + event.key.toLowerCase());
        }
    }
  }, [isOpen, filteredOptions, focusedIndex, onChange]);

  const handleOptionClick = (optionValue) => {
    onChange?.(optionValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  const handleClickOutside = (event) => {
    if (triggerRef.current?.contains(event.target)) return;
    if (menuRef.current?.contains(event.target)) return;
    setIsOpen(false);
  };

  useEffect(() => {
    if (isOpen && menuRef.current) {
      const focusedElement = menuRef.current.querySelector('[data-focused="true"]');
      focusedElement?.scrollIntoView({ block: "nearest" });
    }
  }, [focusedIndex, isOpen]);

  return (
    <div className={`dropdown ${className}`} style={{ position: "relative", display: "inline-flex" }}>
      <button
        ref={triggerRef}
        type="button"
        className="dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--space-2)",
          padding: "10px 16px",
          minHeight: "40px",
          border: "1px solid var(--border-strong)",
          borderRadius: "var(--radius-lg)",
          background: "var(--surface)",
          color: "var(--text-primary)",
          fontSize: "var(--text-sm)",
          fontWeight: 500,
          cursor: disabled ? "not-allowed" : "pointer",
          transition: "all var(--transition-fast)",
          minWidth: "200px",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <span style={{ flex: 1, textAlign: "left", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown size={16} style={{ color: "var(--text-muted)", flexShrink: 0, transition: "transform var(--transition-fast)" }} />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="dropdown-menu"
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            minWidth: "200px",
            maxWidth: "320px",
            padding: "var(--space-2)",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-xl)",
            boxShadow: "var(--shadow-lg)",
            zIndex: 100,
            maxHeight: "300px",
            overflowY: "auto",
            animation: "scale-in var(--transition-fast) both",
          }}
        >
          {searchable && (
            <div style={{ marginBottom: "var(--space-2)" }}>
              <div style={{ position: "relative" }}>
                <Search size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="text"
                  className="dropdown-search"
                  placeholder="Search…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setFocusedIndex(0);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: "100%",
                    padding: "var(--space-2) var(--space-3) var(--space-2) 36px",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                    fontSize: "var(--text-sm)",
                    background: "var(--surface)",
                  }}
                />
              </div>
            </div>
          )}

          {filteredOptions.length === 0 ? (
            <div style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>
              No options found
            </div>
          ) : (
            filteredOptions.map((option, index) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                data-focused={index === focusedIndex}
                className="dropdown-item"
                onClick={() => handleOptionClick(option.value)}
                onMouseEnter={() => setFocusedIndex(index)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-3)",
                  width: "100%",
                  padding: "var(--space-2) var(--space-3)",
                  border: "none",
                  background: index === focusedIndex ? "var(--surface-hover)" : option.value === value ? "var(--accent-soft)" : "transparent",
                  borderRadius: "var(--radius-md)",
                  color: option.value === value ? "var(--accent)" : "var(--text-primary)",
                  fontSize: "var(--text-sm)",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all var(--transition-fast)",
                }}
              >
                {option.icon && <span style={{ display: "flex" }}>{option.icon}</span>}
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={{ fontWeight: option.value === value ? 500 : 400 }}>{option.label}</div>
                  {option.description && (
                    <div style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)", marginTop: "2px" }}>
                      {option.description}
                    </div>
                  )}
                </div>
                {option.value === value && <Check size={16} style={{ color: "var(--accent)" }} />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function Select({ options = [], value, onChange, placeholder = "Select…", disabled = false, className = "", name, "aria-label": ariaLabel, error, help, ...props }) {
  const errorId = error ? `${name}-error` : undefined;
  const helpId = help ? `${name}-help` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="form-field">
      <label htmlFor={name} className="form-field-label" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "var(--text-sm)", fontWeight: 550, marginBottom: "var(--space-2)", color: "var(--text-primary)" }}>
        {props.label}
        {props.optional && <span className="form-field-optional" style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)", fontWeight: 400 }}>Optional</span>}
      </label>
      <Dropdown
        options={options}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        ariaLabel={ariaLabel}
        name={name}
        className={className}
      />
      {help && <p className="form-field-help" id={helpId} style={{ color: "var(--text-secondary)", fontSize: "var(--text-xs)", lineHeight: "var(--leading-normal)", marginTop: "var(--space-1)" }}>{help}</p>}
      {error && <p className="form-field-error" id={errorId} style={{ color: "var(--error)", fontSize: "var(--text-xs)", marginTop: "var(--space-1)", display: "flex", alignItems: "center", gap: "4px" }}>{error}</p>}
    </div>
  );
}