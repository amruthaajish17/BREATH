import React, { useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useBreathStore } from '../store/useBreathStore';
import type { AccentTheme, AppearanceMode } from '../types/breath';
import { BREATH_THEMES, THEME_LIST } from './tokens';
import { ThemePreviewCard } from './ThemePreviewCard';
import { LiveDashboardPreview } from './LiveDashboardPreview';
import { AccessibilityOverride } from './AccessibilityOverride';

export const ThemeGallery: React.FC = () => {
  const accentTheme = useBreathStore((s) => s.accentTheme);
  const appearance = useBreathStore((s) => s.appearance);
  const setAccentTheme = useBreathStore((s) => s.setAccentTheme);
  const setAppearance = useBreathStore((s) => s.setAppearance);

  const [previewThemeId, setPreviewThemeId] = useState<AccentTheme>(accentTheme);

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const resolvedMode: 'light' | 'dark' =
    appearance === 'dark' || (appearance === 'system' && prefersDark) ? 'dark' : 'light';

  const modeOptions: { id: AppearanceMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
    { id: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
  ];

  const previewDef = BREATH_THEMES[previewThemeId] ?? BREATH_THEMES.ocean;

  return (
    <div className="space-y-6">
      {/* Header & Light / Dark / System Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Personalised Visual Themes
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Choose an artistic visual identity for BREATH. Clinical safety colours always remain unchanged.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] self-start sm:self-auto"
          role="group"
          aria-label="Display mode"
        >
          {modeOptions.map((opt) => {
            const active = appearance === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAppearance(opt.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.icon}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 + 2 Responsive Theme Gallery */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        {THEME_LIST.map((theme, idx) => {
          const spanClass = idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3';
          return (
            <div key={theme.id} className={spanClass}>
              <ThemePreviewCard
                theme={theme}
                mode={resolvedMode}
                isApplied={accentTheme === theme.id}
                isPreviewing={previewThemeId === theme.id}
                onPreview={() => setPreviewThemeId(theme.id)}
                onApply={() => {
                  setPreviewThemeId(theme.id);
                  setAccentTheme(theme.id);
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Larger Live Dashboard Preview */}
      <LiveDashboardPreview
        theme={previewDef}
        mode={resolvedMode}
        isApplied={accentTheme === previewDef.id}
        onApply={() => setAccentTheme(previewDef.id)}
      />

      {/* Simplified High-Contrast Accessibility Override */}
      <AccessibilityOverride />
    </div>
  );
};
