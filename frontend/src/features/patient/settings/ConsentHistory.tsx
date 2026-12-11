import React from 'react';
import { Clock } from 'lucide-react';

export const ConsentHistory: React.FC = () => {
  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
        <h3 className="text-sm font-bold text-[var(--text-primary)]">Consent History</h3>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Recorded consent timestamps and policy versions are retrieved from the account backend.
      </p>
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-xs text-[var(--text-muted)]">
        Consent history is currently unavailable until the account consent-ledger endpoint is connected.
      </div>
    </div>
  );
};
