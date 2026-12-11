import { AlertTriangle } from 'lucide-react';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
        className="w-full max-w-md rounded-xl border p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start gap-3">
          {destructive && (
            <div
              style={{ backgroundColor: 'rgba(220, 38, 38, 0.12)', color: 'var(--status-alert)' }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
          )}
          <div>
            <h3 id="confirm-dialog-title" className="text-base font-bold">
              {title}
            </h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {description}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            className="min-h-[44px] rounded-lg border px-4 py-2 text-xs font-semibold hover:opacity-80"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              backgroundColor: destructive ? 'var(--status-alert)' : 'var(--accent-primary)',
              color: destructive ? '#FFFFFF' : '#000000',
            }}
            className="min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
