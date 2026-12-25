import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Theme-aware bottom sheet / modal confirmation dialog.
 * Replaces window.alert / window.confirm for Capacitor WebView safety.
 */
export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  secondaryActionLabel,
  onSecondaryAction,
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mz-confirm-title"
    >
      <div
        className="mz-fade-enter absolute inset-0 bg-[var(--mz-backdrop)] backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="mz-sheet-enter relative z-10 w-full max-w-md rounded-t-2xl border border-[var(--mz-border)] bg-[var(--mz-surface)] p-5 mz-safe-bottom sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--mz-border-strong)] sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <h2
            id="mz-confirm-title"
            className="text-[17px] font-semibold tracking-tight text-[var(--mz-text)]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--mz-text-muted)] transition-colors hover:bg-[var(--mz-surface-subtle)] hover:text-[var(--mz-text)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <p className="mt-2 text-[14px] leading-relaxed text-[var(--mz-text-secondary)]">
          {description}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[var(--mz-border)] bg-transparent px-4 text-[14px] font-medium text-[var(--mz-text-secondary)] transition-colors hover:bg-[var(--mz-surface-subtle)] hover:text-[var(--mz-text)]"
          >
            {cancelLabel}
          </button>

          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[44px] rounded-xl border border-[var(--mz-border-strong)] bg-[var(--mz-surface-subtle)] px-4 text-[14px] font-medium text-[var(--mz-text)] transition-colors hover:bg-[var(--mz-surface-hover)]"
            >
              {secondaryActionLabel}
            </button>
          )}

          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-xl border px-4 text-[14px] font-medium transition-colors ${
              destructive
                ? 'border-[var(--mz-missed-border)] bg-[var(--mz-missed-soft)] text-[var(--mz-missed-text)] hover:opacity-90'
                : 'border-[var(--mz-accent-border)] bg-[var(--mz-accent-soft)] text-[var(--mz-accent-text)] hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
