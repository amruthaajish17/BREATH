import type { SignalQuality, VitalReading } from '../types/breath';
import { HealthTrendChart } from './HealthTrendChart';
import { useTheme } from '../theme/ThemeProvider';
import { ThemeIllustration } from '../theme/ThemeIllustration';

interface VitalMetricCardProps {
  title: string;
  value: number | null;
  unit: string;
  baseline?: string;
  isStale?: boolean;
  signalQuality: SignalQuality;
  trendData?: VitalReading[];
  metricKey?: 'spo2' | 'heartRate' | 'respRate';
  chartColor?: string;
  experimental?: boolean;
}

export function VitalMetricCard({
  title,
  value,
  unit,
  baseline,
  isStale = false,
  signalQuality,
  trendData,
  metricKey,
  chartColor = '#10B981',
  experimental = false,
}: VitalMetricCardProps) {
  const isUnavailable = signalQuality === 'no_contact' || signalQuality === 'poor' || value === null;
  const { activeTheme, highContrast } = useTheme();

  return (
    <div
      style={{
        background: highContrast ? 'var(--bg-surface)' : 'var(--gradient-card)',
        borderColor: 'var(--border-color)',
      }}
      className={`relative overflow-hidden rounded-xl border p-5 flex flex-col justify-between transition-opacity ${
        isStale ? 'opacity-65' : ''
      }`}
    >
      {!highContrast && !isUnavailable && (
        <ThemeIllustration
          theme={activeTheme}
          variant="card"
          className="absolute bottom-0 right-0 w-36 h-24 opacity-80 z-0"
        />
      )}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            {title}
          </span>
          {experimental && (
            <span
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              className="rounded px-1.5 py-0.5 text-[10px] font-medium"
            >
              Experimental
            </span>
          )}
          {baseline && !experimental && (
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {baseline}
            </span>
          )}
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {isUnavailable ? '—' : value}
          </span>
          <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {unit}
          </span>
        </div>

        {isUnavailable && (
          <p className="mt-1 text-xs font-medium" style={{ color: 'var(--status-watch)' }}>
            {signalQuality === 'no_contact' ? 'No skin contact — adjust watch' : 'Signal unavailable'}
          </p>
        )}
        {isStale && !isUnavailable && (
          <p className="mt-1 text-xs font-medium" style={{ color: 'var(--status-offline)' }}>
            Stale reading — device offline
          </p>
        )}
      </div>

      {trendData && metricKey && (
        <div className="mt-4">
          <HealthTrendChart
            data={trendData}
            metric={metricKey}
            unit={unit}
            label={title}
            color={chartColor}
            range="1h"
            height={135}
            baseline={metricKey === 'spo2' ? 96 : undefined}
            baselineBand={metricKey === 'heartRate' ? [68, 76] : undefined}
          />
        </div>
      )}
    </div>
  );
}
