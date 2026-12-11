import React, { useState } from 'react';
import { Activity, Battery, Cloud, RefreshCw, Watch, Wifi, X } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';

interface DeviceDiagnosticsProps {
  onClose: () => void;
}

export const DeviceDiagnostics: React.FC<DeviceDiagnosticsProps> = ({ onClose }) => {
  const { device, signalQuality, isOffline, lastUpdated, syncNow, isSyncing } = useBreathStore();
  const [diagNote, setDiagNote] = useState<string | null>(null);

  const rows = [
    {
      label: 'Device Connectivity',
      value: device.connected ? 'Connected' : 'Disconnected',
      icon: <Watch className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Battery State',
      value: `${device.battery}%`,
      icon: <Battery className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Wi-Fi Signal',
      value: device.wifiConnected ? `${device.wifiSsid} (${device.signal})` : 'Disconnected',
      icon: <Wifi className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Sensor Contact',
      value: signalQuality.replace('_', ' '),
      icon: <Activity className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Cloud Connection',
      value: isOffline ? 'Offline' : 'Connected',
      icon: <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Last Sync',
      value: new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      icon: <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Pending Records',
      value: `${device.pendingRecords} queued`,
      icon: <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
    {
      label: 'Firmware & Model',
      value: `${device.modelVersion} • FW ${device.firmwareVersion}`,
      icon: <Watch className="w-3.5 h-3.5 text-[var(--accent-primary)]" />,
    },
  ];

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Device Diagnostics</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Live telemetry from your currently paired device state.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close diagnostics"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
              {row.icon}
              <span>{row.label}</span>
            </div>
            <p className="text-xs font-bold text-[var(--text-primary)] mt-1 capitalize">
              {row.value}
            </p>
          </div>
        ))}
      </div>

      {diagNote && (
        <div className="rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-3 py-2 text-xs text-[var(--status-watch)]">
          {diagNote}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <button
          type="button"
          disabled={isSyncing}
          onClick={() => syncNow()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Syncing...' : 'Sync Pending Records'}
        </button>
        <button
          type="button"
          onClick={() =>
            setDiagNote(
              'Hardware ping & sensor self-test require an active BLE/cloud device bridge.'
            )
          }
          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
        >
          Run Hardware Self-Test
        </button>
      </div>
    </div>
  );
};
