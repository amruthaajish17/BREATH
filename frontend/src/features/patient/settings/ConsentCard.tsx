import React, { useState } from 'react';
import { FileText, Lock } from 'lucide-react';

interface ConsentCategory {
  id: string;
  title: string;
  required: boolean;
  why: string;
  processed: string;
  withdrawn: string;
  enabled: boolean;
}

const INITIAL_CONSENTS: ConsentCategory[] = [
  {
    id: 'essential',
    title: 'Essential Respiratory Monitoring',
    required: true,
    why: 'Required to display live SpO2, heart rate, respiratory rate, and critical alerts.',
    processed: 'Watch sensor readings, timestamps, and device connectivity state.',
    withdrawn: 'Core monitoring cannot function without this category; you must delete your account to withdraw.',
    enabled: true,
  },
  {
    id: 'cloud',
    title: 'Cloud Synchronisation & Backup',
    required: false,
    why: 'Keeps your trend history available across devices and supports caregiver sharing.',
    processed: 'Encrypted vital time-series and alert logs.',
    withdrawn: 'Readings remain on your local device only; caregiver dashboards will stop updating.',
    enabled: true,
  },
  {
    id: 'baseline',
    title: 'Personalised Risk Assessment',
    required: false,
    why: 'Adapts alert thresholds to your personal resting baseline.',
    processed: 'Resting SpO2, heart rate, and respiratory rate patterns.',
    withdrawn: 'BREATH falls back to standard clinical population thresholds.',
    enabled: true,
  },
  {
    id: 'caregiver',
    title: 'Caregiver Data Sharing',
    required: false,
    why: 'Allows authorised caregivers to view your status and receive alerts.',
    processed: 'Selected vital categories and alert notifications.',
    withdrawn: 'All active caregiver sessions are paused.',
    enabled: true,
  },
];

export const ConsentCard: React.FC = () => {
  const [categories, setCategories] = useState<ConsentCategory[]>(INITIAL_CONSENTS);
  const [notice, setNotice] = useState<string | null>(null);

  const toggleCategory = (id: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id && !c.required ? { ...c, enabled: !c.enabled } : c))
    );
    setNotice('Consent preference updated locally. Backend consent ledger sync is pending integration.');
  };

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
          <Lock className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Consent & Privacy Controls</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Review why each data category exists, what is processed, and what happens if consent is withdrawn.
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-3 py-2 text-xs text-[var(--status-watch)]">
          {notice}
        </div>
      )}

      <div className="space-y-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-[var(--text-primary)]">{cat.title}</h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-muted)]">
                  {cat.required ? 'Essential' : 'Optional'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={cat.enabled}
                disabled={cat.required}
                onChange={() => toggleCategory(cat.id)}
                aria-label={cat.title}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
            </div>
            <div className="grid gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <p><strong className="text-[var(--text-primary)]">Why it exists:</strong> {cat.why}</p>
              <p><strong className="text-[var(--text-primary)]">Processed:</strong> {cat.processed}</p>
              <p><strong className="text-[var(--text-primary)]">If withdrawn:</strong> {cat.withdrawn}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-color)] text-xs">
        <a
          href="#privacy-policy"
          onClick={(e) => {
            e.preventDefault();
            setNotice('Privacy Policy document link is pending backend/legal hosting.');
          }}
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <FileText className="w-3.5 h-3.5" />
          Privacy Policy
        </a>
        <a
          href="#terms-of-use"
          onClick={(e) => {
            e.preventDefault();
            setNotice('Terms of Use document link is pending backend/legal hosting.');
          }}
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <FileText className="w-3.5 h-3.5" />
          Terms of Use
        </a>
      </div>
    </div>
  );
};
