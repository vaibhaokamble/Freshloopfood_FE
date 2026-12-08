import { LoaderCircle } from "lucide-react";

export function Skeleton({ className = "", variant = "text", width, height }) {
  const baseStyles = {
    background: "linear-gradient(90deg, var(--surface-muted) 25%, var(--surface-hover) 50%, var(--surface-muted) 75%)",
    backgroundSize: "200% 100%",
    animation: "skeleton-loading 1.5s ease-in-out infinite",
    borderRadius: "var(--radius-md)",
  };

  const variantStyles = {
    text: { height: "16px", width: width || "100%" },
    "text-sm": { height: "12px", width: width || "60%" },
    title: { height: "28px", width: width || "40%", borderRadius: "var(--radius-sm)" },
    card: { height: height || "120px", width: width || "100%", borderRadius: "var(--radius-xl)" },
    avatar: { width: "40px", height: "40px", borderRadius: "var(--radius-full)" },
    button: { height: "40px", width: width || "120px", borderRadius: "var(--radius-lg)" },
    badge: { height: "20px", width: width || "60px", borderRadius: "var(--radius-full)" },
    tableRow: { height: "56px", width: "100%" },
    circle: { width: "40px", height: "40px", borderRadius: "var(--radius-full)" },
  };

  return (
    <div
      className={`skeleton ${className}`}
      style={{
        ...baseStyles,
        ...variantStyles[variant],
        ...(width && { width }),
        ...(height && { height }),
      }}
      aria-hidden="true"
    />
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }) {
  return (
    <div className="table-container" role="status" aria-label="Loading table data">
      <table className="table">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i}><Skeleton variant="text-sm" width="80%" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }).map((_, colIndex) => (
                <td key={colIndex}><Skeleton variant="text" width="90%" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonCard({ className = "" }) {
  return (
    <div className={`card skeleton-card ${className}`} aria-hidden="true">
      <div className="card-header">
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <Skeleton variant="avatar" />
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Skeleton variant="title" width="60%" />
            <Skeleton variant="text-sm" width="40%" />
          </div>
        </div>
      </div>
      <div className="card-body">
        <Skeleton variant="text" width="100%" />
        <Skeleton variant="text" width="80%" />
        <Skeleton variant="text-sm" width="60%" />
      </div>
    </div>
  );
}

export function SkeletonList({ items = 5 }) {
  return (
    <div role="status" aria-label="Loading list" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} style={{ display: "flex", gap: "16px", alignItems: "center", padding: "16px" }}>
          <Skeleton variant="avatar" />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
            <Skeleton variant="title" width="50%" />
            <Skeleton variant="text-sm" width="70%" />
          </div>
          <Skeleton variant="badge" />
        </div>
      ))}
    </div>
  );
}

export function LoadingSpinner({ size = 24, className = "" }) {
  return (
    <LoaderCircle
      size={size}
      className={`spin ${className}`}
      style={{ color: "var(--accent)" }}
      aria-hidden="true"
    />
  );
}

export function LoadingState({ message = "Loading…", size = 24 }) {
  return (
    <div className="table-state" role="status" style={{ minHeight: "200px" }}>
      <LoadingSpinner size={size} />
      <p style={{ marginTop: "16px", color: "var(--text-secondary)" }}>{message}</p>
    </div>
  );
}