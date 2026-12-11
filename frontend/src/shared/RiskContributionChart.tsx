import type { ExplanationFactor } from '../types/breath';

interface RiskContributionChartProps {
  factors: ExplanationFactor[];
}

export function RiskContributionChart({ factors }: RiskContributionChartProps) {
  const sorted = [...factors].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  const maxAbs = Math.max(0.5, ...sorted.map((f) => Math.abs(f.contribution)));

  return (
    <div className="space-y-3" role="region" aria-label="Risk factor contributions">
      <div className="flex justify-between text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
        <span>← Reduces estimated risk</span>
        <span>0</span>
        <span>Increases estimated risk →</span>
      </div>

      <div className="space-y-2.5">
        {sorted.map((exp) => {
          const pct = Math.min(50, (Math.abs(exp.contribution) / maxAbs) * 50);
          const isPositive = exp.contribution >= 0;

          return (
            <div key={exp.feature} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-primary)' }}>{exp.label}</span>
                <span
                  className="font-semibold tabular-nums"
                  style={{ color: isPositive ? 'var(--status-alert)' : 'var(--status-ok)' }}
                >
                  {isPositive ? `+${exp.contribution.toFixed(2)}` : exp.contribution.toFixed(2)}
                </span>
              </div>

              {/* Diverging Track */}
              <div
                className="relative h-2.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                {/* Zero Reference Line */}
                <div
                  className="absolute top-0 bottom-0 left-1/2 w-px z-10"
                  style={{ backgroundColor: 'var(--text-muted)' }}
                />
                <div
                  className="absolute top-0 bottom-0 rounded-full"
                  style={{
                    left: isPositive ? '50%' : `${50 - pct}%`,
                    width: `${pct}%`,
                    backgroundColor: isPositive ? 'var(--status-alert)' : 'var(--status-ok)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
