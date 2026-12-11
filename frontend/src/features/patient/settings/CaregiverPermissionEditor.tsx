import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export interface CaregiverPermissions {
  currentVitals: boolean;
  historicalTrends: boolean;
  monitoringStatus: boolean;
  alertHistory: boolean;
  deviceStatus: boolean;
}

interface CaregiverPermissionEditorProps {
  caregiverName: string;
  relationship: string;
  initialPermissions: CaregiverPermissions;
  onSave: (permissions: CaregiverPermissions) => void;
  onCancel: () => void;
}

const PERMISSION_LABELS: { key: keyof CaregiverPermissions; label: string; desc: string }[] = [
  { key: 'currentVitals', label: 'Current Vitals', desc: 'Live SpO2, heart rate, and respiratory rate.' },
  { key: 'historicalTrends', label: 'Historical Trends', desc: '24-hour, 7-day, and 30-day trend charts.' },
  { key: 'monitoringStatus', label: 'Monitoring Status', desc: 'Stable, Elevated Risk, and Critical Alert state.' },
  { key: 'alertHistory', label: 'Alert History', desc: 'Past respiratory alerts and acknowledgements.' },
  { key: 'deviceStatus', label: 'Device Status', desc: 'Watch battery, Wi-Fi, and sync timestamps.' },
];

export const CaregiverPermissionEditor: React.FC<CaregiverPermissionEditorProps> = ({
  caregiverName,
  relationship,
  initialPermissions,
  onSave,
  onCancel,
}) => {
  const [perms, setPerms] = useState<CaregiverPermissions>(initialPermissions);

  const toggle = (key: keyof CaregiverPermissions) => {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Manage Access — {caregiverName}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">{relationship}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close permission editor"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2">
        {PERMISSION_LABELS.map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</p>
              <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={perms[item.key]}
              onChange={() => toggle(item.key)}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
          </label>
        ))}
      </div>

      <p className="text-[11px] text-[var(--text-muted)]">
        All access permissions are enforced by the backend API.
      </p>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave(perms)}
          className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          Save Permissions
        </button>
      </div>
    </div>
  );
};
