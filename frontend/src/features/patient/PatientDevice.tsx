import { useState } from 'react';
import { Battery, ChevronDown, ChevronUp, RefreshCw, Unlink, Watch, Wifi } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { ConfirmationDialog } from '../../shared/ConfirmationDialog';

export function PatientDevice() {
  const { device, isSyncing, syncNow, unpairDevice } = useBreathStore();
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [confirmUnpair, setConfirmUnpair] = useState(false);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Connected Watch
        </h1>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
          Manage your BREATH wearable, synchronisation, and Wi-Fi provisioning.
        </p>
      </header>

      {/* Main Device Card */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-xl border p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center"
      >
        {/* Visual Watch Representation */}
        <div className="flex justify-center">
          <div
            style={{ backgroundColor: '#080D14', borderColor: 'var(--border-color)' }}
            className="w-36 h-44 rounded-3xl border-4 p-3 flex flex-col justify-between text-white shadow-lg"
          >
            <div className="flex items-center justify-between text-[10px] text-cyan-400 font-semibold">
              <span>BREATH</span>
              <span>{device.battery}%</span>
            </div>
            <div className="text-center">
              <Watch className="h-8 w-8 mx-auto text-cyan-400 mb-1" />
              <div className="text-xs font-bold">{device.connected ? 'Connected' : 'Unpaired'}</div>
              <div className="text-[10px] text-gray-400">{device.modelVersion}</div>
            </div>
            <div className="text-[10px] text-center text-gray-400">Signal: {device.signal}</div>
          </div>
        </div>

        {/* Status & Progress Indicators */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">{device.name}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Last successful sync: {new Date(device.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                {device.pendingRecords} pending records
              </p>
            </div>
            <span
              style={{
                backgroundColor: device.connected ? 'var(--status-ok-bg)' : 'var(--bg-secondary)',
                color: device.connected ? 'var(--status-ok)' : 'var(--status-offline)',
              }}
              className="rounded-full px-3 py-1 text-xs font-semibold"
            >
              {device.connected ? 'Online & Synced' : 'Disconnected'}
            </span>
          </div>

          {/* Battery & Buffer Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Battery className="h-3.5 w-3.5" style={{ color: 'var(--status-ok)' }} /> Battery
                </span>
                <span className="font-bold tabular-nums">{device.battery}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="h-full rounded-full" style={{ width: `${device.battery}%`, backgroundColor: 'var(--status-ok)' }} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium">Local Flash Buffer</span>
                <span className="font-bold tabular-nums">
                  {device.bufferUsedPercent}% ({device.bufferUsedKB} KB)
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${device.bufferUsedPercent}%`, backgroundColor: 'var(--accent-primary)' }}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => syncNow()}
              disabled={isSyncing}
              style={{ backgroundColor: 'var(--accent-primary)', color: '#000000' }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
            <div
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold"
            >
              <Wifi className="h-4 w-4" style={{ color: 'var(--status-ok)' }} />
              <span>Wi-Fi: {device.wifiSsid}</span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmUnpair(true)}
              style={{ borderColor: 'var(--border-color)', color: 'var(--status-alert)' }}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold hover:opacity-80"
            >
              <Unlink className="h-4 w-4" />
              <span>Unpair Device</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Technical Diagnostics */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-xl border"
      >
        <button
          type="button"
          onClick={() => setShowDiagnostics((s) => !s)}
          className="w-full flex items-center justify-between p-5 text-sm font-semibold text-left"
        >
          <span>Advanced Technical Diagnostics</span>
          {showDiagnostics ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showDiagnostics && (
          <div className="px-5 pb-5 pt-2 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs" style={{ borderColor: 'var(--border-color)' }}>
            <div>
              <div style={{ color: 'var(--text-secondary)' }}>Firmware</div>
              <div className="font-bold mt-0.5">{device.firmwareVersion}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)' }}>Personalised Model</div>
              <div className="font-bold mt-0.5">{device.modelVersion}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)' }}>Calibration</div>
              <div className="font-bold mt-0.5">{device.personalizationState}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)' }}>Wi-Fi Status</div>
              <div className="font-bold mt-0.5">{device.wifiConnected ? 'Connected' : 'Offline'}</div>
            </div>
          </div>
        )}
      </div>

      <ConfirmationDialog
        open={confirmUnpair}
        title="Unpair BREATH Watch"
        description="Unpairing removes this watch from your account. Local readings on the watch will be preserved until reset."
        confirmLabel="Unpair"
        destructive
        onConfirm={() => {
          unpairDevice();
          setConfirmUnpair(false);
        }}
        onCancel={() => setConfirmUnpair(false)}
      />
    </div>
  );
}
