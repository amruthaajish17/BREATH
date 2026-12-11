import React from 'react';
import { Check, Eye } from 'lucide-react';
import type { BreathThemeDefinition } from './tokens';
import { ThemeIllustration } from './ThemeIllustration';

interface ThemePreviewCardProps {
  theme: BreathThemeDefinition;
  mode: 'light' | 'dark';
  isApplied: boolean;
  isPreviewing: boolean;
  onPreview: () => void;
  onApply: () => void;
}

export const ThemePreviewCard: React.FC<ThemePreviewCardProps> = ({
  theme,
  mode,
  isApplied,
  isPreviewing,
  onPreview,
  onApply,
}) => {
  const tokens = theme[mode];

  return (
    <div
      className={`group flex flex-col rounded-2xl border-2 transition-all overflow-hidden ${
        isApplied
          ? 'border-[var(--accent-primary)] shadow-md'
          : isPreviewing
            ? 'border-[var(--text-secondary)] shadow-sm'
            : 'border-[var(--border-color)] hover:border-[var(--text-muted)]'
      }`}
      style={{ backgroundColor: 'var(--bg-surface)' }}
    >
      {/* Actual Miniature Dashboard Preview */}
      <div
        className="relative p-3.5 h-44 overflow-hidden border-b"
        style={{
          backgroundColor: tokens.bgApp,
          borderColor: tokens.borderColor,
          color: tokens.textPrimary,
        }}
      >
        <div className="flex h-full gap-2.5">
          {/* Mini Sidebar */}
          <div
            className="w-10 rounded-xl p-1.5 flex flex-col items-center gap-1.5 border shrink-0"
            style={{
              backgroundColor: tokens.bgSidebar,
              borderColor: tokens.borderColor,
            }}
          >
            <div
              className="w-5 h-5 rounded-md"
              style={{ backgroundColor: tokens.accentPrimary }}
            />
            <div
              className="w-5 h-1.5 rounded-full opacity-70"
              style={{ backgroundColor: tokens.accentPrimary }}
            />
            <div
              className="w-5 h-1.5 rounded-full opacity-25"
              style={{ backgroundColor: tokens.textMuted }}
            />
            <div
              className="w-5 h-1.5 rounded-full opacity-25"
              style={{ backgroundColor: tokens.textMuted }}
            />
          </div>

          {/* Mini Main Content */}
          <div className="flex-1 flex flex-col gap-2 min-w-0">
            {/* Mini Greeting Banner */}
            <div
              className="relative rounded-xl p-2.5 border overflow-hidden"
              style={{
                background: tokens.gradientHero,
                borderColor: tokens.borderColor,
              }}
            >
              <ThemeIllustration
                theme={theme.id}
                variant="banner"
                mode={mode}
                className="absolute inset-y-0 right-0 w-28 h-full opacity-95"
              />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold leading-tight">
                    Good morning, Helen
                  </div>
                  <div
                    className="text-[8px] mt-0.5"
                    style={{ color: tokens.textSecondary }}
                  >
                    Respiratory status stable
                  </div>
                </div>
                <span
                  className="px-1.5 py-0.5 rounded-full text-[8px] font-bold shrink-0"
                  style={{
                    backgroundColor: mode === 'dark' ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
                    color: mode === 'dark' ? '#10B981' : '#047857',
                  }}
                >
                  OK
                </span>
              </div>
            </div>

            {/* Mini Vital Cards */}
            <div className="grid grid-cols-2 gap-2 flex-1">
              <div
                className="relative rounded-xl p-2 border overflow-hidden flex flex-col justify-between"
                style={{
                  background: tokens.gradientCard,
                  borderColor: tokens.borderColor,
                }}
              >
                <ThemeIllustration
                  theme={theme.id}
                  variant="card"
                  mode={mode}
                  className="absolute bottom-0 right-0 w-16 h-10 opacity-85"
                />
                <span
                  className="text-[8px] font-semibold uppercase tracking-wider relative z-10"
                  style={{ color: tokens.textMuted }}
                >
                  SpO2
                </span>
                <div className="text-sm font-bold tabular-nums relative z-10">
                  96<span className="text-[9px] font-normal ml-0.5">%</span>
                </div>
              </div>

              <div
                className="relative rounded-xl p-2 border overflow-hidden flex flex-col justify-between"
                style={{
                  background: tokens.gradientCard,
                  borderColor: tokens.borderColor,
                }}
              >
                <span
                  className="text-[8px] font-semibold uppercase tracking-wider relative z-10"
                  style={{ color: tokens.textMuted }}
                >
                  Heart Rate
                </span>
                <div className="text-sm font-bold tabular-nums relative z-10">
                  72<span className="text-[9px] font-normal ml-0.5">bpm</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Badge */}
        {isApplied && (
          <div className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary)] text-white shadow">
            <Check className="w-3 h-3" /> Active
          </div>
        )}
      </div>

      {/* Card Footer: Metadata, Swatches & Actions */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{theme.name}</h3>
            <div className="flex items-center gap-1" aria-label={`${theme.name} colour swatches`}>
              {theme.swatches.map((hex) => (
                <span
                  key={hex}
                  className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/20"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mt-0.5">
            {theme.tagline}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
            {theme.personality}
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-color)]">
          <button
            type="button"
            onClick={onPreview}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              isPreviewing
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-input)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {isPreviewing ? 'Previewing' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={onApply}
            disabled={isApplied}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
              isApplied
                ? 'bg-[var(--bg-secondary)] text-[var(--text-muted)] cursor-default'
                : 'bg-[var(--accent-primary)] text-white hover:opacity-90'
            }`}
          >
            {isApplied ? 'Applied' : 'Apply Theme'}
          </button>
        </div>
      </div>
    </div>
  );
};
