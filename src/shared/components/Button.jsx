import { forwardRef } from "react";
import { LoaderCircle } from "lucide-react";

export const Button = forwardRef(function Button({
  variant = "primary",
  size = "default",
  children,
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = "",
  type = "button",
  ...props
}, ref) {
  const variants = {
    primary: "button primary",
    secondary: "button secondary",
    outline: "button secondary",
    ghost: "button ghost",
    danger: "button danger",
    success: "button success",
  };

  const sizes = {
    sm: { padding: "6px 12px", fontSize: "var(--text-xs)", minHeight: "32px", gap: "6px" },
    default: { padding: "10px 16px", fontSize: "var(--text-sm)", minHeight: "40px", gap: "8px" },
    lg: { padding: "12px 24px", fontSize: "var(--text-base)", minHeight: "48px", gap: "10px" },
  };

  return (
    <button
      ref={ref}
      type={type}
      className={`${variants[variant]} ${fullWidth ? "button-full" : ""} ${className}`.trim()}
      style={sizes[size]}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
      {!loading && leftIcon && <span aria-hidden="true">{leftIcon}</span>}
      <span>{children}</span>
      {!loading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
    </button>
  );
});

Button.displayName = "Button";

export function IconButton({
  variant = "ghost",
  size = "default",
  children,
  loading = false,
  disabled = false,
  className = "",
  "aria-label": ariaLabel,
  ...props
}) {
  const variants = {
    ghost: "button ghost",
    primary: "button primary",
    secondary: "button secondary",
    danger: "button danger",
  };

  const sizes = {
    sm: { padding: "6px", minHeight: "32px", minWidth: "32px" },
    default: { padding: "8px", minHeight: "40px", minWidth: "40px" },
    lg: { padding: "12px", minHeight: "48px", minWidth: "48px" },
  };

  return (
    <button
      type="button"
      className={`${variants[variant]} ${className}`.trim()}
      style={sizes[size]}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      {...props}
    >
      {loading ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : children}
    </button>
  );
}

export function ButtonGroup({ children, className = "", ...props }) {
  return (
    <div className={`inline-flex ${className}`} role="group" {...props}>
      {children}
    </div>
  );
}
