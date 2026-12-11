import React from 'react';
import { useTheme } from './ThemeProvider';
import { ThemeIllustration } from './ThemeIllustration';

interface ThemedGreetingBannerProps {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const ThemedGreetingBanner: React.FC<ThemedGreetingBannerProps> = ({
  title,
  subtitle,
  badge,
  actions,
  className = '',
}) => {
  const { activeTheme, highContrast } = useTheme();

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-color)] p-5 md:p-6 shadow-sm ${className}`}
      style={{
        background: highContrast ? 'var(--bg-surface)' : 'var(--gradient-hero)',
      }}
    >
      {!highContrast && (
        <ThemeIllustration
          theme={activeTheme}
          variant="banner"
          className="absolute inset-y-0 right-0 w-72 md:w-96 h-full z-0"
        />
      )}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          {badge && <div className="mb-1">{badge}</div>}
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{subtitle}</p>
        </div>
        {actions && <div className="shrink-0 flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </section>
  );
};
