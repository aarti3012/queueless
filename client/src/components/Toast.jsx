import { useEffect } from "react";
import { AlertCircleIcon, CheckCircleIcon, XIcon } from "./Icons";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3400);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div
      className={`toast ${isError ? "error" : "success"}`}
      role="status"
      aria-live="polite"
    >
      {isError ? <AlertCircleIcon size={17} /> : <CheckCircleIcon size={17} />}
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        <XIcon size={15} />
      </button>
    </div>
  );
}
