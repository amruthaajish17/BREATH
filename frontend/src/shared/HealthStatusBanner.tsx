import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import type { RiskState } from '../types/breath';

interface HealthStatusBannerProps {
  riskState: RiskState;
  personalizationState: string;
  modelVersion: string;
  onAcknowledge?: () => void;
}

export function HealthStatusBanner({
  riskState,
  personalizationState,
  modelVersion,
  onAcknowledge,
}: HealthStatusBannerProps) {
  if (riskState === 'ALERT') {
    return null; // Handled by ActiveAlertPanel for maximum emergency clarity
  }

  const isWatch = riskState === 'Elevated Risk';

  return (
    <section
      aria-label="Health status summary"
      style={{
        backgroundColor: isWatch ? 'var(--status-watch-bg)' : 'var(--bg-surface)',
        borderColor: isWatch ? 'var(--status-watch-border)' : 'var(--border-color)',
      }}
      className="rounded-xl border p-5 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            style={{
              backgroundColor: isWatch ? 'var(--status-watch-bg)' : 'var(--status-ok-bg)',
              color: isWatch ? 'var(--status-watch)' : 'var(--status-ok)',
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          >
            {isWatch ? <AlertTriangle className="h-6 w-6" /> : <CheckCircle2 className="h-6 w-6" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {isWatch ? 'Elevated Risk Detected' : 'Respiratory Status Stable'}
              </h2>
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
              >
                <Sparkles className="h-3 w-3" style={{ color: 'var(--accent-primary)' }} />
                {modelVersion} • {personalizationState}
              </span>
            </div>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {isWatch
                ? 'A subtle shift from your personal baseline was detected. Keep your reliever inhaler nearby and rest.'
                : 'Your SpO₂ and heart rate are within your personalised 7-day baseline.'}
            </p>
          </div>
        </div>

        {isWatch && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onAcknowledge && (
              <button
                type="button"
                onClick={onAcknowledge}
                style={{ backgroundColor: 'var(--status-watch)', color: '#000000' }}
                className="min-h-[44px] rounded-lg px-4 py-2 text-xs font-bold hover:opacity-90 transition-opacity"
              >
                Acknowledge
              </button>
            )}
            <Link
              to="/patient/trends"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="min-h-[44px] inline-flex items-center rounded-lg border px-4 py-2 text-xs font-semibold hover:opacity-80"
            >
              View Trends
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
