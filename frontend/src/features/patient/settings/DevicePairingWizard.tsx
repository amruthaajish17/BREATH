import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Watch, Wifi, X } from 'lucide-react';

interface DevicePairingWizardProps {
  onClose: () => void;
}

type Step = 'prep' | 'wifi' | 'code' | 'verify';

export const DevicePairingWizard: React.FC<DevicePairingWizardProps> = ({ onClose }) => {
  const [step, setStep] = useState<Step>('prep');
  const [ssid, setSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleVerify = () => {
    setError(null);
    if (code.trim().length !== 6) {
      setError('Please enter the 6-digit pairing code shown on your BREATH Watch.');
      return;
    }
    setStep('verify');
  };

  return (
    <div className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-2">
          <Watch className="w-4 h-4 text-[var(--accent-primary)]" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Pair New BREATH Device</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pairing wizard"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
        <span className={step === 'prep' ? 'text-[var(--accent-primary)]' : ''}>1. Prepare</span>
        <span>→</span>
        <span className={step === 'wifi' ? 'text-[var(--accent-primary)]' : ''}>2. Wi-Fi</span>
        <span>→</span>
        <span className={step === 'code' ? 'text-[var(--accent-primary)]' : ''}>3. Pairing Code</span>
        <span>→</span>
        <span className={step === 'verify' ? 'text-[var(--accent-primary)]' : ''}>4. Verify</span>
      </div>

      {step === 'prep' && (
        <div className="space-y-3 text-xs text-[var(--text-secondary)]">
          <p>1. Charge your BREATH Watch to at least 20%.</p>
          <p>2. Hold the side button for 3 seconds until the pairing screen appears.</p>
          <p>3. Keep the watch within 2 metres of this device.</p>
          <button
            type="button"
            onClick={() => setStep('wifi')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Continue to Wi-Fi <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {step === 'wifi' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <Wifi className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Configure 2.4 GHz Wi-Fi Network</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Network Name (SSID)</span>
              <input
                type="text"
                value={ssid}
                onChange={(e) => setSsid(e.target.value)}
                placeholder="Home Wi-Fi"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Password</span>
              <input
                type="password"
                value={wifiPass}
                onChange={(e) => setWifiPass(e.target.value)}
                placeholder="Wi-Fi password"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('prep')}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (!ssid.trim()) {
                  setError('Please enter your Wi-Fi network name.');
                  return;
                }
                setError(null);
                setStep('code');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Next: Pairing Code <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 'code' && (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              6-Digit Pairing Code
            </span>
            <input
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 482910"
              className="w-full max-w-xs rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-sm font-mono tracking-widest text-[var(--text-primary)]"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('wifi')}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleVerify}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Verify Connection <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 'verify' && (
        <div className="space-y-3 rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] p-4 text-xs text-[var(--status-watch)]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Hardware Pairing Pending Backend & BLE Bridge</p>
              <p className="mt-1 leading-relaxed">
                Pairing code <strong>{code}</strong> and Wi-Fi SSID <strong>{ssid}</strong> are validated, but live hardware pairing requires the Bluetooth/Cloud pairing service. No device link was fabricated.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('code')}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-semibold text-[var(--status-alert)]">{error}</p>}
    </div>
  );
};
