import { useEffect, useRef, useState, useCallback } from "react";
import { X, CircleCheck, CircleAlert, AlertCircle, Info } from "lucide-react";

const icons = {
  success: CircleCheck,
  error: AlertCircle,
  warning: CircleAlert,
  info: Info,
};

const defaultTitles = {
  success: "Saved",
  error: "Error",
  warning: "Action needed",
  info: "Information",
};

export function Toast({ notification, onDismiss }) {
  const { kind, message, title } = notification;
  const Icon = icons[kind] || CircleCheck;
  const timeoutRef = useRef(null);

  useEffect(() => {
    timeoutRef.current = setTimeout(() => onDismiss(), 6000);
    return () => clearTimeout(timeoutRef.current);
  }, [onDismiss]);

  return (
    <div
      className={`toast ${kind}`}
      role={kind === "warning" || kind === "error" ? "alert" : "status"}
      aria-live={kind === "warning" || kind === "error" ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <Icon size={20} aria-hidden="true" />
      <div className="toast-copy">
        <strong>{title || defaultTitles[kind] || "Notification"}</strong>
        <span>{message}</span>
      </div>
      <button
        className="icon-button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastContainer({ notifications, onDismiss }) {
  if (!notifications.length) return null;

  return (
    <div className="toast-container">
      {notifications.map((notification, index) => (
        <Toast
          key={notification.id || index}
          notification={notification}
          onDismiss={() => onDismiss(notification.id || index)}
        />
      ))}
    </div>
  );
}

export function useToast() {
  const [notifications, setNotifications] = useState([]);

  const show = useCallback((notification) => {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [...prev, { ...notification, id }]);
  }, []);

  const dismiss = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const success = useCallback((message, title) => show({ kind: "success", message, title }), [show]);
  const error = useCallback((message, title) => show({ kind: "error", message, title }), [show]);
  const warning = useCallback((message, title) => show({ kind: "warning", message, title }), [show]);
  const info = useCallback((message, title) => show({ kind: "info", message, title }), [show]);

  return { notifications, show, dismiss, success, error, warning, info };
}
