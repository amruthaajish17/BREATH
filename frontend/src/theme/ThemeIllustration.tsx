import React from 'react';
import type { AccentTheme } from '../types/breath';
import { BREATH_THEMES } from './tokens';

export type IllustrationVariant = 'banner' | 'card' | 'empty' | 'sidebar';

interface ThemeIllustrationProps {
  theme: AccentTheme;
  variant?: IllustrationVariant;
  className?: string;
  /** Optional explicit mode override for previews; otherwise uses CSS variables */
  mode?: 'light' | 'dark';
}

/**
 * Lightweight, non-interactive vector illustrations for each BREATH theme.
 * Excluded from accessibility tree and automatically hidden in high-contrast mode.
 */
export const ThemeIllustration: React.FC<ThemeIllustrationProps> = ({
  theme,
  variant = 'card',
  className = '',
  mode,
}) => {
  const def = BREATH_THEMES[theme];
  const primary = mode ? def[mode].illustrationPrimary : 'var(--illus-primary)';
  const secondary = mode ? def[mode].illustrationSecondary : 'var(--illus-secondary)';
  const accent = mode ? def[mode].illustrationAccent : 'var(--illus-accent)';

  const baseClass = `theme-illustration pointer-events-none select-none ${className}`;

  if (theme === 'ocean') {
    if (variant === 'banner') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 140"
          preserveAspectRatio="none"
          className={baseClass}
        >
          <path
            d="M0 95 Q 80 55, 160 90 T 320 82 T 400 95 L 400 140 L 0 140 Z"
            fill={secondary}
            fillOpacity="0.18"
          />
          <path
            d="M0 110 Q 95 75, 190 105 T 360 98 L 400 108 L 400 140 L 0 140 Z"
            fill={primary}
            fillOpacity="0.14"
          />
          <circle cx="345" cy="36" r="24" fill={accent} fillOpacity="0.22" />
          <circle cx="345" cy="36" r="38" stroke={secondary} strokeOpacity="0.18" strokeWidth="1.5" fill="none" />
        </svg>
      );
    }
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 220 100"
        preserveAspectRatio="none"
        className={baseClass}
      >
        <path
          d="M0 68 Q 55 40, 110 66 T 220 58 L 220 100 L 0 100 Z"
          fill={secondary}
          fillOpacity="0.16"
        />
        <path
          d="M0 82 Q 65 58, 130 80 T 220 74 L 220 100 L 0 100 Z"
          fill={primary}
          fillOpacity="0.12"
        />
        <circle cx="185" cy="24" r="14" fill={accent} fillOpacity="0.18" />
      </svg>
    );
  }

  if (theme === 'forest') {
    if (variant === 'banner') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 140"
          preserveAspectRatio="xMaxYMax slice"
          className={baseClass}
        >
          {/* Elegant botanical leaf silhouettes */}
          <path
            d="M320 140 C320 95, 350 60, 388 45 C375 88, 355 120, 320 140 Z"
            fill={primary}
            fillOpacity="0.16"
          />
          <path
            d="M285 140 C275 100, 295 65, 325 48 C320 85, 305 118, 285 140 Z"
            fill={secondary}
            fillOpacity="0.18"
          />
          <path
            d="M355 140 C365 110, 385 90, 400 82 L 400 140 Z"
            fill={accent}
            fillOpacity="0.22"
          />
          <path
            d="M320 140 Q 345 95, 378 56"
            stroke={primary}
            strokeOpacity="0.24"
            strokeWidth="1.5"
            fill="none"
          />
        </svg>
      );
    }
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 110"
        preserveAspectRatio="xMaxYMax slice"
        className={baseClass}
      >
        <path
          d="M125 110 C122 72, 145 42, 172 28 C164 65, 148 92, 125 110 Z"
          fill={primary}
          fillOpacity="0.14"
        />
        <path
          d="M98 110 C92 80, 108 55, 130 44 C126 72, 114 94, 98 110 Z"
          fill={secondary}
          fillOpacity="0.16"
        />
        <circle cx="152" cy="86" r="18" fill={accent} fillOpacity="0.14" />
      </svg>
    );
  }

  if (theme === 'sunset') {
    if (variant === 'banner') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 140"
          preserveAspectRatio="xMaxYMax slice"
          className={baseClass}
        >
          <circle cx="335" cy="54" r="38" fill={accent} fillOpacity="0.30" />
          <circle cx="335" cy="54" r="24" fill={primary} fillOpacity="0.20" />
          <path
            d="M160 140 Q 240 85, 320 118 T 400 105 L 400 140 Z"
            fill={secondary}
            fillOpacity="0.22"
          />
          <path
            d="M220 140 Q 300 102, 400 124 L 400 140 Z"
            fill={primary}
            fillOpacity="0.16"
          />
        </svg>
      );
    }
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 200 100"
        preserveAspectRatio="xMaxYMax slice"
        className={baseClass}
      >
        <circle cx="164" cy="36" r="26" fill={accent} fillOpacity="0.24" />
        <path
          d="M60 100 Q 125 60, 200 84 L 200 100 Z"
          fill={secondary}
          fillOpacity="0.20"
        />
      </svg>
    );
  }

  if (theme === 'rose') {
    if (variant === 'banner') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 140"
          preserveAspectRatio="xMaxYMid slice"
          className={baseClass}
        >
          {/* Overlapping translucent petals & organic circles */}
          <ellipse cx="340" cy="48" rx="34" ry="18" transform="rotate(-25 340 48)" fill={secondary} fillOpacity="0.20" />
          <ellipse cx="360" cy="72" rx="34" ry="18" transform="rotate(20 360 72)" fill={primary} fillOpacity="0.16" />
          <ellipse cx="322" cy="76" rx="30" ry="16" transform="rotate(65 322 76)" fill={accent} fillOpacity="0.26" />
          <circle cx="342" cy="64" r="10" fill={primary} fillOpacity="0.22" />
          <circle cx="275" cy="115" r="32" fill={accent} fillOpacity="0.16" />
        </svg>
      );
    }
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 100"
        preserveAspectRatio="xMaxYMax slice"
        className={baseClass}
      >
        <ellipse cx="144" cy="56" rx="26" ry="14" transform="rotate(-28 144 56)" fill={secondary} fillOpacity="0.18" />
        <ellipse cx="154" cy="74" rx="24" ry="13" transform="rotate(24 154 74)" fill={primary} fillOpacity="0.14" />
        <circle cx="122" cy="84" r="20" fill={accent} fillOpacity="0.20" />
      </svg>
    );
  }

  // Midnight Purple: Crescent moon, geometric mountain silhouettes, subtle stars
  if (variant === 'banner') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 400 140"
        preserveAspectRatio="xMaxYMax slice"
        className={baseClass}
      >
        {/* Crescent moon */}
        <path
          d="M352 24 A 18 18 0 1 0 368 48 A 14 14 0 1 1 352 24 Z"
          fill={accent}
          fillOpacity="0.42"
        />
        {/* Subtle stars */}
        <circle cx="295" cy="30" r="1.8" fill={accent} fillOpacity="0.55" />
        <circle cx="318" cy="48" r="1.4" fill={accent} fillOpacity="0.45" />
        <circle cx="272" cy="54" r="1.5" fill={secondary} fillOpacity="0.45" />
        {/* Layered geometric mountains */}
        <polygon points="210,140 285,68 355,140" fill={secondary} fillOpacity="0.20" />
        <polygon points="280,140 345,78 400,140" fill={primary} fillOpacity="0.18" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 100"
      preserveAspectRatio="xMaxYMax slice"
      className={baseClass}
    >
      <circle cx="132" cy="22" r="1.5" fill={accent} fillOpacity="0.5" />
      <circle cx="158" cy="18" r="1.2" fill={accent} fillOpacity="0.4" />
      <polygon points="75,100 125,52 175,100" fill={secondary} fillOpacity="0.18" />
      <polygon points="118,100 156,62 180,100" fill={primary} fillOpacity="0.16" />
    </svg>
  );
};
