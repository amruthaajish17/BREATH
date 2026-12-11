import type { AccentTheme } from '../types/breath';

export interface ThemePaletteSwatches {
  primary: string;
  secondary: string;
  highlight: string;
  surface: string;
}

export interface ThemeModeTokens {
  bgApp: string;
  bgSurface: string;
  bgSidebar: string;
  bgSecondary: string;
  bgInput: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderColor: string;
  accentPrimary: string;
  accentSoft: string;
  gradientHero: string;
  gradientCard: string;
  illustrationPrimary: string;
  illustrationSecondary: string;
  illustrationAccent: string;
  chartPrimary: string;
  chartSecondary: string;
  chartTertiary: string;
}

export interface BreathThemeDefinition {
  id: AccentTheme;
  name: string;
  tagline: string;
  personality: string;
  motif: 'waves' | 'botanical' | 'sun' | 'petals' | 'celestial';
  swatches: [string, string, string, string];
  light: ThemeModeTokens;
  dark: ThemeModeTokens;
}

/**
 * Independent semantic safety tokens.
 * Personalisation must NEVER override these colours.
 */
export const SEMANTIC_SAFETY_TOKENS = {
  light: {
    ok: '#047857',
    okBg: '#ECFDF5',
    okBorder: '#A7F3D0',
    watch: '#92400E',
    watchBg: '#FFF7E6',
    watchBorder: '#FDE68A',
    alert: '#B91C1C',
    alertBg: '#FEF2F2',
    alertBorder: '#FECACA',
    alertFg: '#FFFFFF',
    offline: '#64748B',
  },
  dark: {
    ok: '#10B981',
    okBg: 'rgba(16, 185, 129, 0.12)',
    okBorder: 'rgba(16, 185, 129, 0.35)',
    watch: '#F59E0B',
    watchBg: 'rgba(245, 158, 11, 0.14)',
    watchBorder: 'rgba(245, 158, 11, 0.40)',
    alert: '#EF4444',
    alertBg: 'rgba(239, 68, 68, 0.14)',
    alertBorder: 'rgba(239, 68, 68, 0.40)',
    alertFg: '#000000',
    offline: '#94A3B8',
  },
} as const;

export const BREATH_THEMES: Record<AccentTheme, BreathThemeDefinition> = {
  ocean: {
    id: 'ocean',
    name: 'Ocean Calm',
    tagline: 'Cool, calm, reassuring & breathable',
    personality: 'Flowing ocean waves, smooth organic curves, and underwater-inspired gradients that evoke rhythmic breathing.',
    motif: 'waves',
    swatches: ['#061C2D', '#036B9B', '#22D3EE', '#A5F3FC'],
    light: {
      bgApp: '#EFFAFF',
      bgSurface: '#FFFFFF',
      bgSidebar: '#F5FCFF',
      bgSecondary: '#E0F5FE',
      bgInput: '#F0FAFF',
      textPrimary: '#061C2D',
      textSecondary: '#254B63',
      textMuted: '#4A6E85',
      borderColor: '#BAE6FD',
      accentPrimary: '#036B9B',
      accentSoft: '#E0F2FE',
      gradientHero: 'linear-gradient(135deg, #E0F7FF 0%, #CFFAFE 55%, #EFFAFF 100%)',
      gradientCard: 'linear-gradient(160deg, #FFFFFF 0%, #F0FAFF 100%)',
      illustrationPrimary: '#036B9B',
      illustrationSecondary: '#22D3EE',
      illustrationAccent: '#A5F3FC',
      chartPrimary: '#036B9B',
      chartSecondary: '#0891B2',
      chartTertiary: '#0E7490',
    },
    dark: {
      bgApp: '#061C2D',
      bgSurface: '#0B273D',
      bgSidebar: '#092135',
      bgSecondary: '#11344F',
      bgInput: '#082032',
      textPrimary: '#F0F9FF',
      textSecondary: '#BAE6FD',
      textMuted: '#7DD3FC',
      borderColor: '#164E63',
      accentPrimary: '#22D3EE',
      accentSoft: 'rgba(34, 211, 238, 0.14)',
      gradientHero: 'linear-gradient(135deg, #082B44 0%, #0C3B5E 55%, #061C2D 100%)',
      gradientCard: 'linear-gradient(160deg, #0B273D 0%, #082134 100%)',
      illustrationPrimary: '#22D3EE',
      illustrationSecondary: '#036B9B',
      illustrationAccent: '#A5F3FC',
      chartPrimary: '#22D3EE',
      chartSecondary: '#38BDF8',
      chartTertiary: '#A5F3FC',
    },
  },
  forest: {
    id: 'forest',
    name: 'Forest Green',
    tagline: 'Natural, balanced, restorative & fresh',
    personality: 'Botanical leaf silhouettes, abstract branches, and layered foliage for a grounded, restorative atmosphere.',
    motif: 'botanical',
    swatches: ['#041E17', '#047857', '#34D399', '#BEF264'],
    light: {
      bgApp: '#F0FDF4',
      bgSurface: '#FFFFFF',
      bgSidebar: '#F4FBF6',
      bgSecondary: '#DCFCE7',
      bgInput: '#F7FEF9',
      textPrimary: '#041E17',
      textSecondary: '#1E4638',
      textMuted: '#3F6B5A',
      borderColor: '#BBF7D0',
      accentPrimary: '#047857',
      accentSoft: '#D1FAE5',
      gradientHero: 'linear-gradient(135deg, #DCFCE7 0%, #ECFDF5 60%, #F0FDF4 100%)',
      gradientCard: 'linear-gradient(160deg, #FFFFFF 0%, #F2FBF5 100%)',
      illustrationPrimary: '#047857',
      illustrationSecondary: '#34D399',
      illustrationAccent: '#BEF264',
      chartPrimary: '#047857',
      chartSecondary: '#059669',
      chartTertiary: '#65A30D',
    },
    dark: {
      bgApp: '#041E17',
      bgSurface: '#082B22',
      bgSidebar: '#06241C',
      bgSecondary: '#0E3B2F',
      bgInput: '#05221A',
      textPrimary: '#ECFDF5',
      textSecondary: '#A7F3D0',
      textMuted: '#6EE7B7',
      borderColor: '#14533F',
      accentPrimary: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.14)',
      gradientHero: 'linear-gradient(135deg, #0A382B 0%, #0E4938 55%, #041E17 100%)',
      gradientCard: 'linear-gradient(160deg, #082B22 0%, #05211A 100%)',
      illustrationPrimary: '#34D399',
      illustrationSecondary: '#047857',
      illustrationAccent: '#BEF264',
      chartPrimary: '#34D399',
      chartSecondary: '#6EE7B7',
      chartTertiary: '#BEF264',
    },
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Glow',
    tagline: 'Warm, energetic, optimistic & uplifting',
    personality: 'Abstract sun circles, layered sunset hills, and soft curved horizons with warm, uplifting clarity.',
    motif: 'sun',
    swatches: ['#F97360', '#FDA487', '#FFC58B', '#FFE5CC'],
    light: {
      bgApp: '#FFF6EE',
      bgSurface: '#FFFFFF',
      bgSidebar: '#FFF9F4',
      bgSecondary: '#FFE5CC',
      bgInput: '#FFFBF7',
      textPrimary: '#241510',
      textSecondary: '#5C382B',
      textMuted: '#7C5343',
      borderColor: '#FED7AA',
      accentPrimary: '#C2410C',
      accentSoft: '#FFEDD5',
      gradientHero: 'linear-gradient(135deg, #FFE5CC 0%, #FFD6BA 55%, #FFF6EE 100%)',
      gradientCard: 'linear-gradient(160deg, #FFFFFF 0%, #FFF8F2 100%)',
      illustrationPrimary: '#F97360',
      illustrationSecondary: '#FDA487',
      illustrationAccent: '#FFC58B',
      chartPrimary: '#C2410C',
      chartSecondary: '#EA580C',
      chartTertiary: '#D97706',
    },
    dark: {
      bgApp: '#241510',
      bgSurface: '#311D17',
      bgSidebar: '#2B1914',
      bgSecondary: '#412820',
      bgInput: '#261712',
      textPrimary: '#FFF7ED',
      textSecondary: '#FED7AA',
      textMuted: '#FDBA74',
      borderColor: '#5B372B',
      accentPrimary: '#FDA487',
      accentSoft: 'rgba(253, 164, 135, 0.16)',
      gradientHero: 'linear-gradient(135deg, #43261C 0%, #522E21 55%, #241510 100%)',
      gradientCard: 'linear-gradient(160deg, #311D17 0%, #271712 100%)',
      illustrationPrimary: '#F97360',
      illustrationSecondary: '#FDA487',
      illustrationAccent: '#FFC58B',
      chartPrimary: '#FDA487',
      chartSecondary: '#F97360',
      chartTertiary: '#FFC58B',
    },
  },
  rose: {
    id: 'rose',
    name: 'Rose Pink',
    tagline: 'Gentle, positive, elegant & expressive',
    personality: 'Refined abstract flower petals, overlapping translucent circles, and soft rose-magenta gradients.',
    motif: 'petals',
    swatches: ['#26091E', '#BE185D', '#F472B6', '#FBCFE8'],
    light: {
      bgApp: '#FFF1F7',
      bgSurface: '#FFFFFF',
      bgSidebar: '#FFF5F9',
      bgSecondary: '#FCE7F3',
      bgInput: '#FFF8FB',
      textPrimary: '#26091E',
      textSecondary: '#5E2448',
      textMuted: '#7F4268',
      borderColor: '#FBCFE8',
      accentPrimary: '#BE185D',
      accentSoft: '#FCE7F3',
      gradientHero: 'linear-gradient(135deg, #FCE7F3 0%, #FBCFE8 55%, #FFF1F7 100%)',
      gradientCard: 'linear-gradient(160deg, #FFFFFF 0%, #FFF5FA 100%)',
      illustrationPrimary: '#BE185D',
      illustrationSecondary: '#F472B6',
      illustrationAccent: '#FBCFE8',
      chartPrimary: '#BE185D',
      chartSecondary: '#DB2777',
      chartTertiary: '#9D174D',
    },
    dark: {
      bgApp: '#26091E',
      bgSurface: '#340E2A',
      bgSidebar: '#2D0B24',
      bgSecondary: '#471539',
      bgInput: '#290A20',
      textPrimary: '#FDF2F8',
      textSecondary: '#FBCFE8',
      textMuted: '#F9A8D4',
      borderColor: '#611D4E',
      accentPrimary: '#F472B6',
      accentSoft: 'rgba(244, 114, 182, 0.16)',
      gradientHero: 'linear-gradient(135deg, #4A143B 0%, #5D1A4A 55%, #26091E 100%)',
      gradientCard: 'linear-gradient(160deg, #340E2A 0%, #290B21 100%)',
      illustrationPrimary: '#F472B6',
      illustrationSecondary: '#BE185D',
      illustrationAccent: '#FBCFE8',
      chartPrimary: '#F472B6',
      chartSecondary: '#F9A8D4',
      chartTertiary: '#E879F9',
    },
  },
  purple: {
    id: 'purple',
    name: 'Midnight Purple',
    tagline: 'Bold, modern, peaceful & expressive',
    personality: 'Crescent moon, geometric mountain silhouettes, and subtle stars in a calm celestial composition.',
    motif: 'celestial',
    swatches: ['#100B29', '#241749', '#7954DB', '#C4B5FD'],
    light: {
      bgApp: '#F5F3FF',
      bgSurface: '#FFFFFF',
      bgSidebar: '#F7F5FF',
      bgSecondary: '#EDE9FE',
      bgInput: '#FAF9FF',
      textPrimary: '#100B29',
      textSecondary: '#372963',
      textMuted: '#5B4C8A',
      borderColor: '#DDD6FE',
      accentPrimary: '#6D28D9',
      accentSoft: '#EDE9FE',
      gradientHero: 'linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 55%, #F5F3FF 100%)',
      gradientCard: 'linear-gradient(160deg, #FFFFFF 0%, #F7F5FF 100%)',
      illustrationPrimary: '#7954DB',
      illustrationSecondary: '#A78BFA',
      illustrationAccent: '#C4B5FD',
      chartPrimary: '#6D28D9',
      chartSecondary: '#7954DB',
      chartTertiary: '#4F46E5',
    },
    dark: {
      bgApp: '#100B29',
      bgSurface: '#1A123C',
      bgSidebar: '#150F33',
      bgSecondary: '#241749',
      bgInput: '#130D30',
      textPrimary: '#F5F3FF',
      textSecondary: '#DDD6FE',
      textMuted: '#C4B5FD',
      borderColor: '#3B2873',
      accentPrimary: '#A78BFA',
      accentSoft: 'rgba(167, 139, 250, 0.16)',
      gradientHero: 'linear-gradient(135deg, #241749 0%, #312063 55%, #100B29 100%)',
      gradientCard: 'linear-gradient(160deg, #1A123C 0%, #130D30 100%)',
      illustrationPrimary: '#A78BFA',
      illustrationSecondary: '#7954DB',
      illustrationAccent: '#C4B5FD',
      chartPrimary: '#A78BFA',
      chartSecondary: '#C4B5FD',
      chartTertiary: '#818CF8',
    },
  },
};

export const THEME_LIST: BreathThemeDefinition[] = [
  BREATH_THEMES.ocean,
  BREATH_THEMES.forest,
  BREATH_THEMES.sunset,
  BREATH_THEMES.rose,
  BREATH_THEMES.purple,
];
