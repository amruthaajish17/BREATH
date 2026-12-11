import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DestructiveActionDialogProps {
  open: boolean;
  title: string;
  description: string;
  consequences?: string[];
  confirmLabel: string;
  requirePassword?: boolean;
  onCancel: () => void;
  onConfirm: (password?: string) => void;
}

export const DestructiveActionDialog: React.FC<DestructiveActionDialogProps> = ({
  open,
  title,
  description,
  consequences = [],
  confirmLabel,
  requirePassword = false,
  onCancel,
  onConfirm,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleConfirm = () => {
    if (requirePassword && password.trim().length < 4) {
      setError('Please enter your account password to confirm this action.');
      return;
    }
    setError(null);
    onConfirm(requirePassword ? password : undefined);
    setPassword('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="destructive-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--status-alert-border)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[var(--status-alert)]">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h3 id="destructive-dialog-title" className="text-base font-bold">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>

        {consequences.length > 0 && (
          <ul className="space-y-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-primary)]">
            {consequences.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="text-[var(--status-alert)] font-bold">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        {requirePassword && (
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Re-enter password to confirm
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Account password"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        )}

        {error && <p className="text-xs font-semibold text-[var(--status-alert)]">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-xl bg-[var(--status-alert)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
