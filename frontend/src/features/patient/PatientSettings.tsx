import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  HelpCircle,
  Lock,
  LogOut,
  Palette,
  Shield,
  User,
  Watch,
} from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import type { AccentTheme, AppearanceMode, TextSize } from '../../types/breath';
import { ConfirmationDialog } from '../../shared/ConfirmationDialog';

type SettingsTab = 'account' | 'safety' | 'devices' | 'preferences' | 'privacy' | 'support';

const ACCENT_OPTIONS: { id: AccentTheme; label: string; color: string }[] = [
  { id: 'ocean', label: 'Ocean Blue', color: '#007F9E' },
  { id: 'forest', label: 'Forest Green', color: '#059669' },
  { id: 'sunset', label: 'Sunset Orange', color: '#EA580C' },
  { id: 'rose', label: 'Rose Pink', color: '#DB2777' },
  { id: 'purple', label: 'Midnight Purple', color: '#7C3AED' },
];

export function PatientSettings() {
  const {
    patientName,
    userEmail,
    role,
    appearance,
    accentTheme,
    textSize,
    highContrast,
    device,
    setAppearance,
    setAccentTheme,
    setTextSize,
    setHighContrast,
    signOut,
  } = useBreathStore();

  const [tab, setTab] = useState<SettingsTab>('preferences');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const navItems: { id: SettingsTab; label: string; icon: typeof User }[] = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'safety', label: 'Health & Safety', icon: Bell },
    { id: 'devices', label: 'Connected Devices', icon: Watch },
    { id: 'preferences', label: 'Appearance & Accessibility', icon: Palette },
    { id: 'privacy', label: 'Privacy & Data', icon: Lock },
    { id: 'support', label: 'Support & Disclaimer', icon: HelpCircle },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Settings
        </h1>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
          Manage your account, personalisation, accessibility, and safety preferences.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Secondary Settings Navigation */}
        <nav
          aria-label="Settings sections"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="rounded-xl border p-2 h-fit flex lg:flex-col gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap text-left min-h-[44px]"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Settings Content */}
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="lg:col-span-3 rounded-xl border p-6 space-y-6"
        >
          {tab === 'account' && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold">Account</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-lg p-3.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Name</div>
                  <div className="font-semibold mt-0.5">{role === 'caregiver' ? 'Henry James' : patientName}</div>
                </div>
                <div className="rounded-lg p-3.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Email</div>
                  <div className="font-semibold mt-0.5">{userEmail}</div>
                </div>
              </div>
              <div className="pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => setConfirmSignOut(true)}
                  style={{ color: 'var(--status-alert)', borderColor: 'var(--border-color)' }}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold hover:opacity-80"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'safety' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">Health & Safety</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Tier 1 local watch alerts cannot be disabled. Manage emergency contacts and caregiver access on the dedicated Contacts page.
              </p>
              <Link
                to="/patient/contacts"
                style={{ backgroundColor: 'var(--accent-primary)', color: '#000000' }}
                className="min-h-[44px] inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
              >
                Open Emergency Contacts & Caregivers →
              </Link>
            </div>
          )}

          {tab === 'devices' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">Connected Devices</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {device.name} • {device.modelVersion} • Battery {device.battery}%
              </p>
              <Link
                to="/patient/device"
                style={{ backgroundColor: 'var(--accent-primary)', color: '#000000' }}
                className="min-h-[44px] inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
              >
                Open Device Management →
              </Link>
            </div>
          )}

          {tab === 'preferences' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold">Appearance & Accessibility</h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  Personalisation never overrides emergency alert colours or warning symbols.
                </p>
              </div>

              {/* Mode */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Theme Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'dark', 'system'] as AppearanceMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAppearance(m)}
                      style={{
                        backgroundColor: appearance === m ? 'var(--accent-soft)' : 'var(--bg-secondary)',
                        borderColor: appearance === m ? 'var(--accent-primary)' : 'transparent',
                        color: appearance === m ? 'var(--accent-primary)' : 'var(--text-primary)',
                      }}
                      className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold capitalize"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Themes */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Personalised Accent Theme
                </label>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAccentTheme(opt.id)}
                      style={{
                        backgroundColor: accentTheme === opt.id ? 'var(--accent-soft)' : 'var(--bg-secondary)',
                        borderColor: accentTheme === opt.id ? opt.color : 'transparent',
                      }}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: opt.color }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Size */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Text Size
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['normal', 'large', 'xlarge'] as TextSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setTextSize(sz)}
                      style={{
                        backgroundColor: textSize === sz ? 'var(--accent-soft)' : 'var(--bg-secondary)',
                        borderColor: textSize === sz ? 'var(--accent-primary)' : 'transparent',
                        color: textSize === sz ? 'var(--accent-primary)' : 'var(--text-primary)',
                      }}
                      className="min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold capitalize"
                    >
                      {sz === 'xlarge' ? 'Extra Large' : sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* High Contrast */}
              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <div className="text-sm font-semibold">High-Contrast Mode</div>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Increases border and surface contrast for low-vision accessibility.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrast}
                  onClick={() => setHighContrast(!highContrast)}
                  style={{
                    backgroundColor: highContrast ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  }}
                  className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors p-1"
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      highContrast ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">Privacy & Data</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Your biometric readings are encrypted in transit and scoped by row-level security. Signing out clears all locally cached health snapshots.
              </p>
              <button
                type="button"
                onClick={() => setConfirmSignOut(true)}
                style={{ color: 'var(--status-alert)', borderColor: 'var(--border-color)' }}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out & Clear Local Cache</span>
              </button>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">About BREATH & Medical Disclaimer</h2>
              <div className="rounded-xl p-4 flex items-start gap-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <Shield className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-primary)' }} />
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  BREATH (Biometric Real-time Early Asthma Threat Handler) is an early-warning support tool and is{' '}
                  <strong>not a medical device or emergency service</strong>. It does not diagnose asthma or replace clinical judgement. In a medical emergency, call{' '}
                  <a href="tel:112" className="underline font-bold" style={{ color: 'var(--status-alert)' }}>
                    112
                  </a>{' '}
                  immediately.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={confirmSignOut}
        title="Sign Out of BREATH"
        description="Signing out will clear all locally cached health readings and pending offline actions from this device."
        confirmLabel="Sign Out"
        destructive
        onConfirm={() => {
          setConfirmSignOut(false);
          signOut();
        }}
        onCancel={() => setConfirmSignOut(false)}
      />
    </div>
  );
}
