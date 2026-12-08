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
    ghost: "button ghost",
    danger: "button danger",
    success: "button success",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs min-h-[32px] gap-1.5",
    default: "px-4 py-2 text-sm min-h-[40px] gap-2",
    lg: "px-6 py-3 text-base min-h-[48px] gap-2.5",
  };

  return (
    <button
      ref={ref}
      type={type}
      className={`${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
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
    sm: "p-1.5 min-h-[32px] min-w-[32px]",
    default: "p-2 min-h-[40px] min-w-[40px]",
    lg: "p-3 min-h-[48px] min-w-[48px]",
  };

  return (
    <button
      type="button"
      className={`${variants[variant]} ${sizes[size]} ${className}`}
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