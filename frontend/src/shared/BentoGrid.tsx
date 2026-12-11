import type { ReactNode } from 'react';

interface BentoGridProps {
  children: ReactNode;
  className?: string;
}

/**
 * 12-column responsive Bento Grid:
 * - Mobile (<768px): 1 column
 * - Tablet (768px–1279px): 6 columns
 * - Desktop (1280px+): 12 columns
 */
export function BentoGrid({ children, className = '' }: BentoGridProps) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 gap-4 lg:gap-5 items-stretch [grid-auto-flow:dense] ${className}`}
    >
      {children}
    </div>
  );
}

interface BentoCardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  noPadding?: boolean;
  tone?: 'default' | 'alert' | 'watch' | 'ok';
}

export function BentoCard({
  children,
  title,
  subtitle,
  action,
  className = '',
  noPadding = false,
  tone = 'default',
}: BentoCardProps) {
  const toneStyle =
    tone === 'alert'
      ? {
          backgroundColor: 'var(--status-alert-bg)',
          borderColor: 'var(--status-alert-border)',
        }
      : tone === 'watch'
      ? {
          backgroundColor: 'var(--status-watch-bg)',
          borderColor: 'var(--status-watch-border)',
        }
      : tone === 'ok'
      ? {
          backgroundColor: 'var(--status-ok-bg)',
          borderColor: 'var(--status-ok-border)',
        }
      : {
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
        };

  return (
    <section
      style={toneStyle}
      className={`min-w-0 rounded-2xl border shadow-xs flex flex-col ${
        noPadding ? '' : 'p-4 sm:p-5'
      } ${className}`}
    >
      {(title || action) && (
        <div
          className={`flex items-start justify-between gap-3 ${
            noPadding ? 'px-4 pt-4 sm:px-5 sm:pt-5 pb-3' : 'mb-3'
          }`}
        >
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm sm:text-base font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">{children}</div>
    </section>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, badge, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1
            className="text-2xl sm:text-[28px] font-semibold tracking-tight leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
