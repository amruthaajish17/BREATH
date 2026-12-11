import React, { useState } from 'react';
import { Database, Download, HardDrive, Trash2 } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';
import { DataExportDialog } from './DataExportDialog';
import { DestructiveActionDialog } from './DestructiveActionDialog';

export const StorageManagementCard: React.FC = () => {
  const { userEmail, patientName, role, isOffline, device, signOut } = useBreathStore();
  const [exportOpen, setExportOpen] = useState(false);
  const [clearCacheOpen, setClearCacheOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const downloadAccountInfo = () => {
    const info = {
      exportedAt: new Date().toISOString(),
      name: patientName,
      email: userEmail || 'Not set',
      role,
    };
    const blob = new Blob([JSON.stringify(info, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'breath-account-info.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
          <Database className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Data Management & Storage</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Export your records, inspect local cache status, or manage account deletion.
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-3 py-2 text-xs text-[var(--status-watch)]">
          {notice}
        </div>
      )}

      {/* Storage & Sync Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <HardDrive className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Local Storage
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Theme preferences & offline queue cached in browser.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
          <p className="text-xs font-semibold text-[var(--text-primary)]">Synchronisation</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            {isOffline ? 'Offline mode active' : 'Online'} • {device.pendingRecords} pending records
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
          <p className="text-xs font-semibold text-[var(--text-primary)]">Data Retention</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Local cache clears on sign-out or manual reset; cloud retention follows account policy.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
        >
          <Download className="w-3.5 h-3.5" />
          Export Health Data
        </button>

        <button
          type="button"
          onClick={downloadAccountInfo}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
        >
          <Download className="w-3.5 h-3.5" />
          Download Account Information
        </button>

        <button
          type="button"
          onClick={() => setClearCacheOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--status-watch)]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Local Cache
        </button>

        <button
          type="button"
          onClick={() => setDeleteAccountOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--status-alert)]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Account
        </button>
      </div>

      <DataExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />

      <DestructiveActionDialog
        open={clearCacheOpen}
        title="Clear local cache?"
        description="This removes cached health snapshots and offline queued actions from this browser. Cloud records are not deleted."
        consequences={[
          ...(device.pendingRecords > 0
            ? [`Warning: ${device.pendingRecords} unsynchronised local records have not been uploaded yet.`]
            : []),
          'You will be signed out of this browser session.',
        ]}
        confirmLabel="Clear Local Cache"
        onCancel={() => setClearCacheOpen(false)}
        onConfirm={() => {
          setClearCacheOpen(false);
          signOut();
        }}
      />

      <DestructiveActionDialog
        open={deleteAccountOpen}
        title="Delete BREATH Account?"
        description="Permanent account deletion removes your profile, paired watch links, and eligible cloud records."
        consequences={[
          'This action cannot be undone.',
          'All caregiver sharing links will be permanently terminated.',
        ]}
        confirmLabel="Confirm Account Deletion"
        requirePassword
        onCancel={() => setDeleteAccountOpen(false)}
        onConfirm={() => {
          setDeleteAccountOpen(false);
          setNotice(
            'Account deletion requires backend verification and is pending backend integration. No cloud records were altered.'
          );
        }}
      />
    </div>
  );
};
