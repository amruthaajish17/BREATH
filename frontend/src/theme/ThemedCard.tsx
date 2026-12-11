import React from 'react';
import { useTheme } from './ThemeProvider';
import { ThemeIllustration, type IllustrationVariant } from './ThemeIllustration';

interface ThemedCardProps {
  children: React.ReactNode;
  className?: string;
  /** Whether to show a subtle decorative illustration at the bottom-right edge */
  showIllustration?: boolean;
  illustrationVariant?: IllustrationVariant;
  /** Critical alerts suppress decorative elements for maximum clarity */
  isCritical?: boolean;
  useGradient?: boolean;
}

export const ThemedCard: React.FC<ThemedCardProps> = ({
  children,
  className = '',
  showIllustration = false,
  illustrationVariant = 'card',
  isCritical = false,
  useGradient = false,
}) => {
  const { activeTheme, highContrast } = useTheme();
  const shouldShowIllustration = showIllustration && !highContrast && !isCritical;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-color)] shadow-sm transition-colors ${className}`}
      style={{
        background: useGradient && !highContrast ? 'var(--gradient-card)' : 'var(--bg-surface)',
      }}
    >
      {shouldShowIllustration && (
        <ThemeIllustration
          theme={activeTheme}
          variant={illustrationVariant}
          className="absolute bottom-0 right-0 w-44 h-28 opacity-90 z-0"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
};
