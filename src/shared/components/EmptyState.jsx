import { Package, Truck, ShoppingBag, Boxes, AlertCircle, Search, Plus } from "lucide-react";
import { Button } from "./Button";

const iconMap = {
  package: Package,
  truck: Truck,
  bag: ShoppingBag,
  boxes: Boxes,
  alert: AlertCircle,
  search: Search,
  plus: Plus,
};

export function EmptyState({
  icon = "package",
  title,
  description,
  action,
  className = "",
}) {
  const Icon = iconMap[icon] || Package;

  return (
    <div className={`empty-state ${className}`} style={{ padding: "var(--space-12) var(--space-6)", textAlign: "center" }}>
      <div className="empty-state-icon" style={{ width: "64px", height: "64px", color: "var(--text-muted)", marginBottom: "var(--space-4)", opacity: 0.6 }}>
        <Icon size={64} />
      </div>
      <h3 className="empty-state-title" style={{ fontFamily: "var(--font-display)", fontSize: "var(--text-xl)", fontWeight: 500, color: "var(--text-primary)", margin: "0 0 var(--space-2)" }}>
        {title}
      </h3>
      {description && (
        <p className="empty-state-description" style={{ fontSize: "var(--text-base)", lineHeight: "var(--leading-relaxed)", maxWidth: "320px", margin: "0 auto var(--space-6)", color: "var(--text-secondary)" }}>
          {description}
        </p>
      )}
      {action && (
        <div className="empty-state-action" style={{ marginTop: "var(--space-2)" }}>
          {action}
        </div>
      )}
    </div>
  );
}

export function EmptyStateWithAction({
  icon = "package",
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = "primary",
  className = "",
}) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={
        <Button variant={actionVariant} onClick={onAction}>
          {actionLabel}
        </Button>
      }
      className={className}
    />
  );
}