import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';

interface DataExportDialogProps {
  open: boolean;
  onClose: () => void;
}

export const DataExportDialog: React.FC<DataExportDialogProps> = ({ open, onClose }) => {
  const { patientName, currentSpo2, currentHr, currentRespRate, lastUpdated, riskState, alerts } =
    useBreathStore();
  const [range, setRange] = useState<'24h' | '7d' | '30d'>('7d');
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [categories, setCategories] = useState({
    vitals: true,
    alerts: true,
    device: false,
  });

  if (!open) return null;

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      patientName,
      dateRange: range,
      ...(categories.vitals
        ? {
            latestVitals: {
              spo2: currentSpo2,
              heartRate: currentHr,
              respiratoryRate: currentRespRate,
              riskState,
              lastUpdated,
            },
          }
        : {}),
      ...(categories.alerts ? { alerts } : {}),
    };

    const content =
      format === 'json'
        ? JSON.stringify(payload, null, 2)
        : `patientName,spo2,heartRate,respiratoryRate,riskState,lastUpdated\n${patientName},${currentSpo2},${currentHr},${currentRespRate},${riskState},${lastUpdated}`;

    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json' : 'text/csv',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `breath-export-${range}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 id="export-dialog-title" className="text-base font-bold text-[var(--text-primary)]">
            Export Authorised Health Data
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">
          Exports only your actual authorised records currently available in BREATH.
        </p>

        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Date Range</span>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as '24h' | '7d' | '30d')}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Data Categories</span>
            <div className="space-y-1.5">
              {[
                { key: 'vitals' as const, label: 'Vital Readings (SpO2, HR, Resp Rate)' },
                { key: 'alerts' as const, label: 'Alert History' },
                { key: 'device' as const, label: 'Device Metadata' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={categories[item.key]}
                    onChange={() =>
                      setCategories((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Export Format</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'json' | 'csv')}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="json">JSON (.json)</option>
              <option value="csv">CSV (.csv)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5" />
            Download Export
          </button>
        </div>
      </div>
    </div>
  );
};
