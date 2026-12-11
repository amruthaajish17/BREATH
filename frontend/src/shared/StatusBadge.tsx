import { AlertTriangle, CheckCircle2, OctagonAlert } from 'lucide-react';
import type { RiskState } from '../types/breath';

interface StatusBadgeProps {
  state: RiskState;
  size?: 'sm' | 'lg';
}

export function StatusBadge({ state, size = 'sm' }: StatusBadgeProps) {
  if (state === 'OK') {
    return (
      <span
        style={{
          color: 'var(--status-ok)',
          backgroundColor: 'var(--status-ok-bg)',
          borderColor: 'var(--status-ok-border)',
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
          size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <CheckCircle2 className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
        <span>Stable</span>
      </span>
    );
  }

  if (state === 'Elevated Risk') {
    return (
      <span
        style={{
          color: 'var(--status-watch)',
          backgroundColor: 'var(--status-watch-bg)',
          borderColor: 'var(--status-watch-border)',
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
          size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <AlertTriangle className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
        <span>Elevated Risk</span>
      </span>
    );
  }

  return (
    <span
      style={{
        backgroundColor: 'var(--status-alert)',
        color: 'var(--status-alert-fg)',
      }}
      className={`inline-flex items-center gap-1.5 rounded-full font-bold ${
        size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <OctagonAlert className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>Critical Alert</span>
    </span>
  );
}
