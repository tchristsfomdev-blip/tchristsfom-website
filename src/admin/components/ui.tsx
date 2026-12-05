"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { statusLabel } from "../lib/format";
import { useAdmin } from "../store/AdminProvider";

export function Badge({ status }: { status: string }) {
  return (
    <span className={`admin-badge admin-badge--${status}`}>{statusLabel(status)}</span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="admin-empty">
      <strong>{title}</strong>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function Skeleton({
  height = 16,
  width = "100%",
}: {
  height?: number;
  width?: string | number;
}) {
  return <div className="admin-skeleton" style={{ height, width }} aria-hidden="true" />;
}

export function Modal({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    ref.current
      ?.querySelector<HTMLElement>("button, input, select, textarea, a")
      ?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="admin-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        ref={ref}
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-modal__head">
          <h2 id={titleId} className="admin-section-title">
            {title}
          </h2>
          <button
            type="button"
            className="admin-btn admin-btn--ghost admin-btn--sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="admin-modal__body">{children}</div>
        {footer ? <div className="admin-modal__foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  title,
  children,
  onClose,
  footer,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="admin-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-drawer__head">
          <h2 id={titleId} className="admin-section-title">
            {title}
          </h2>
          <button
            type="button"
            className="admin-btn admin-btn--ghost admin-btn--sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="admin-drawer__body">{children}</div>
        {footer ? <div className="admin-drawer__foot">{footer}</div> : null}
      </aside>
    </div>
  );
}

export function ToastHost() {
  const { toasts, dismissToast } = useAdmin();
  if (!toasts.length) return null;
  return (
    <div className="admin-toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`admin-toast admin-toast--${toast.tone}`}
          role="status"
        >
          <span>{toast.message}</span>
          <span style={{ display: "flex", gap: "0.35rem" }}>
            {toast.undo ? (
              <button
                type="button"
                className="admin-btn admin-btn--ghost admin-btn--sm"
                onClick={toast.undo}
              >
                Undo
              </button>
            ) : null}
            <button
              type="button"
              className="admin-btn admin-btn--ghost admin-btn--sm"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Field({
  label,
  children,
  error,
  hint,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <div className="admin-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint ? <p className="admin-field__hint">{hint}</p> : null}
      {error ? <p className="admin-field__error">{error}</p> : null}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="admin-stepper" aria-label="Progress">
      {steps.map((step, index) => (
        <div
          key={step}
          className={`admin-step${index === current ? "is-active" : ""}${index < current ? "is-done" : ""}`}
        >
          <span>{index + 1}</span>
          {step}
        </div>
      ))}
    </div>
  );
}

export function Tabs({
  items,
  value,
  onChange,
}: {
  items: Array<{ id: string; label: string }>;
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="admin-tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={value === item.id ? "is-active" : undefined}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
