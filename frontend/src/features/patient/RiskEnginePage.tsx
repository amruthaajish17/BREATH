import React from 'react';
import { Cpu, ShieldCheck } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { ThemedGreetingBanner } from '../../theme/ThemedGreetingBanner';
import { ThemedCard } from '../../theme/ThemedCard';
import { COMPACT_FEATURE_ORDER } from '../../ml/contracts';

export const RiskEnginePage: React.FC = () => {
  const { device, isOffline } = useBreathStore();

  return (
    <div className="space-y-4">
      <ThemedGreetingBanner
        title="Risk Engine & Personalisation"
        subtitle="Inspect your active next-day ML model, personalisation calibration state, and the exact 12-feature compact contract."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <ThemedCard className="p-5 space-y-3" showIllustration>
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Active Model & Calibration</h2>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-[var(--text-muted)]">Population Model</dt>
              <dd className="font-bold mt-0.5">{device.modelVersion}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Calibration State</dt>
              <dd className="font-bold mt-0.5">{device.personalizationState}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Recalibration Method</dt>
              <dd className="font-bold mt-0.5">Backend Platt / Logistic</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Sync Status</dt>
              <dd className="font-bold mt-0.5">{isOffline ? 'Offline' : 'Pending Backend Sync'}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            This model estimates <strong>next-day</strong> asthma exacerbation risk from daily aggregated features. It does not predict an imminent attack within minutes; immediate physiological safety alerts remain independent.
          </p>
        </ThemedCard>

        <ThemedCard className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Compact Model Feature Contract (12 Features)
            </h2>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            SpO2, respiratory rate, and VOC are monitored by hardware for safety/context but are <strong>not</strong> inputs to this compact model.
          </p>
          <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-[var(--bg-secondary)]">
                <tr>
                  <th className="px-2.5 py-1.5">#</th>
                  <th className="px-2.5 py-1.5">Feature</th>
                  <th className="px-2.5 py-1.5">Units</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {COMPACT_FEATURE_ORDER.map((f) => (
                  <tr key={f.name}>
                    <td className="px-2.5 py-1.5 tabular-nums">{f.index}</td>
                    <td className="px-2.5 py-1.5 font-mono">{f.name}</td>
                    <td className="px-2.5 py-1.5 text-[var(--text-secondary)]">{f.units}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ThemedCard>
      </div>
    </div>
  );
};
