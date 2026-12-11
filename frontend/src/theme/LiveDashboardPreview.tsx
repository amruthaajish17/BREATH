import React from 'react';
import { CheckCircle2, Heart, Wind, Thermometer, Watch } from 'lucide-react';
import type { BreathThemeDefinition } from './tokens';
import { ThemeIllustration } from './ThemeIllustration';

interface LiveDashboardPreviewProps {
  theme: BreathThemeDefinition;
  mode: 'light' | 'dark';
  isApplied: boolean;
  onApply: () => void;
}

export const LiveDashboardPreview: React.FC<LiveDashboardPreviewProps> = ({
  theme,
  mode,
  isApplied,
  onApply,
}) => {
  const tokens = theme[mode];

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden shadow-sm">
      <div className="px-5 py-3.5 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-secondary)]">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Live Dashboard Preview — {theme.name} ({mode === 'dark' ? 'Dark' : 'Light'} Mode)
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Inspect how {theme.name} looks across your greeting banner, vital cards, and semantic safety indicators.
          </p>
        </div>
        <button
          type="button"
          onClick={onApply}
          disabled={isApplied}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            isApplied
              ? 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-color)] cursor-default'
              : 'bg-[var(--accent-primary)] text-white hover:opacity-90'
          }`}
        >
          {isApplied ? 'Currently Active' : `Apply ${theme.name}`}
        </button>
      </div>

      {/* Simulated Dashboard Canvas */}
      <div
        className="p-5 md:p-6 space-y-4"
        style={{
          backgroundColor: tokens.bgApp,
          color: tokens.textPrimary,
        }}
      >
        {/* Greeting Banner */}
        <div
          className="relative overflow-hidden rounded-2xl border p-5"
          style={{
            background: tokens.gradientHero,
            borderColor: tokens.borderColor,
          }}
        >
          <ThemeIllustration
            theme={theme.id}
            variant="banner"
            mode={mode}
            className="absolute inset-y-0 right-0 w-72 h-full"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold mb-2"
                style={{
                  backgroundColor: mode === 'dark' ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                  color: mode === 'dark' ? '#10B981' : '#047857',
                  border: `1px solid ${mode === 'dark' ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0'}`,
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Stable — All vitals within baseline
              </span>
              <h4 className="text-lg font-bold">Good morning, Helen</h4>
              <p className="text-xs mt-0.5" style={{ color: tokens.textSecondary }}>
                Your breathing pattern is steady. Watch battery 84% · Synced just now.
              </p>
            </div>
          </div>
        </div>

        {/* Bento Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* SpO2 */}
          <div
            className="relative overflow-hidden rounded-2xl border p-4"
            style={{
              background: tokens.gradientCard,
              borderColor: tokens.borderColor,
            }}
          >
            <ThemeIllustration
              theme={theme.id}
              variant="card"
              mode={mode}
              className="absolute bottom-0 right-0 w-32 h-20 opacity-90"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: tokens.textSecondary }}>
                  SpO2
                </span>
                <Wind className="w-4 h-4" style={{ color: tokens.accentPrimary }} />
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">
                96<span className="text-xs font-normal ml-1">%</span>
              </p>
              <p className="text-[11px] mt-1" style={{ color: tokens.textMuted }}>
                Normal range ≥ 95%
              </p>
            </div>
          </div>

          {/* Heart Rate */}
          <div
            className="relative overflow-hidden rounded-2xl border p-4"
            style={{
              background: tokens.gradientCard,
              borderColor: tokens.borderColor,
            }}
          >
            <ThemeIllustration
              theme={theme.id}
              variant="card"
              mode={mode}
              className="absolute bottom-0 right-0 w-32 h-20 opacity-90"
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: tokens.textSecondary }}>
                  Heart Rate
                </span>
                <Heart className="w-4 h-4" style={{ color: tokens.accentPrimary }} />
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">
                72<span className="text-xs font-normal ml-1">bpm</span>
              </p>
              <p className="text-[11px] mt-1" style={{ color: tokens.textMuted }}>
                Resting baseline
              </p>
            </div>
          </div>

          {/* Environment */}
          <div
            className="relative overflow-hidden rounded-2xl border p-4"
            style={{
              background: tokens.gradientCard,
              borderColor: tokens.borderColor,
            }}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: tokens.textSecondary }}>
                  Environment
                </span>
                <Thermometer className="w-4 h-4" style={{ color: tokens.accentPrimary }} />
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">
                21<span className="text-xs font-normal ml-1">°C</span>
              </p>
              <p className="text-[11px] mt-1" style={{ color: tokens.textMuted }}>
                Humidity 48% · AQI Good
              </p>
            </div>
          </div>

          {/* Connected Watch */}
          <div
            className="relative overflow-hidden rounded-2xl border p-4"
            style={{
              background: tokens.gradientCard,
              borderColor: tokens.borderColor,
            }}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: tokens.textSecondary }}>
                  Connected Watch
                </span>
                <Watch className="w-4 h-4" style={{ color: tokens.accentPrimary }} />
              </div>
              <p className="text-lg font-bold mt-2">BREATH Band</p>
              <p className="text-[11px] mt-1" style={{ color: tokens.textMuted }}>
                BLE Connected · 84%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
