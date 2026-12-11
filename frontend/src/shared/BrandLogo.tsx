interface BrandLogoProps {
  size?: number;
  showName?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  size = 48,
  showName = true,
  subtitle = 'Asthma Monitor',
  className = '',
}: BrandLogoProps) {
  return (
    <div className={`brand-logo flex items-center gap-3 ${className}`}>
      <span
        className="brand-logo-mark shrink-0 overflow-hidden"
        style={{ width: size, height: size }}
      >
        <img
          src="/logo.png"
          alt="BREATH original shield and lung emblem"
          className="h-full w-full object-contain"
        />
      </span>
      {showName && (
        <span className="min-w-0">
          <span className="block text-base font-extrabold tracking-[0.08em] leading-tight" style={{ color: 'var(--text-primary)' }}>
            BREATH
          </span>
          {subtitle && (
            <span className="block mt-0.5 text-xs leading-tight" style={{ color: 'var(--text-secondary)' }}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
