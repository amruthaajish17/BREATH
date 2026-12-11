import { WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  pendingCount: number;
}

export function OfflineBanner({ pendingCount }: OfflineBannerProps) {
  return (
    <div
      role="status"
      style={{
        backgroundColor: 'var(--status-watch-bg)',
        borderColor: 'var(--status-watch-border)',
        color: 'var(--text-primary)',
      }}
      className="border-b px-4 py-2.5 text-xs flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0" style={{ color: 'var(--status-watch)' }} />
        <span>
          <strong>Offline mode:</strong> Tier 1 watch alerts remain active.
          {pendingCount > 0 && ` ${pendingCount} action(s) queued in IndexedDB for sync.`}
        </span>
      </div>
    </div>
  );
}
