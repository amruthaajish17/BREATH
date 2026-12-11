import { useState } from 'react';
import { useBreathStore } from '../../store/useBreathStore';
import { generateTimeWindowSeries, type TimeRangeKey } from '../../mocks/data';
import { HealthTrendChart } from '../../shared/HealthTrendChart';
import { BentoCard, BentoGrid, PageHeader } from '../../shared/BentoGrid';

export function PatientTrends() {
  const [range, setRange] = useState<TimeRangeKey>('1h');
  const { isOffline, alerts } = useBreathStore();
  const data = generateTimeWindowSeries(range, true);

  const spo2Vals = data.map((d) => d.spo2).filter((v): v is number => v !== null);
  const hrVals = data.map((d) => d.heartRate).filter((v): v is number => v !== null);

  const spo2Min = spo2Vals.length ? Math.min(...spo2Vals) : '—';
  const spo2Avg = spo2Vals.length ? Math.round(spo2Vals.reduce((a, b) => a + b, 0) / spo2Vals.length) : '—';
  const hrMax = hrVals.length ? Math.max(...hrVals) : '—';
  const hrAvg = hrVals.length ? Math.round(hrVals.reduce((a, b) => a + b, 0) / hrVals.length) : '—';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vital Trends"
        subtitle="Historical physiological measurements. Missing-data gaps are shown explicitly."
        actions={
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="inline-flex rounded-xl border p-1"
          >
            {(['30m', '1h', '6h', '24h', '7d'] as TimeRangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                style={{
                  backgroundColor: range === r ? 'var(--accent-primary)' : 'transparent',
                  color: range === r ? '#FFFFFF' : 'var(--text-secondary)',
                }}
                className="min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold"
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      {range === '7d' && isOffline && (
        <div
          style={{
            backgroundColor: 'var(--status-watch-bg)',
            borderColor: 'var(--status-watch-border)',
            color: 'var(--status-watch)',
          }}
          className="rounded-xl border p-4 text-sm"
        >
          <strong>Needs sync:</strong> 7-day history requires cloud connectivity. Ranges up to 24h are available from the local buffer.
        </div>
      )}

      <BentoGrid>
        {/* Row 1: Summary Stat Cards (3 cols each) */}
        <BentoCard title="SpO₂ Average" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--status-ok)' }}>{spo2Avg}%</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Baseline: 96%</div>
        </BentoCard>
        <BentoCard title="SpO₂ Minimum" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums">{spo2Min}%</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Selected {range} window</div>
        </BentoCard>
        <BentoCard title="Heart Rate Avg" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--accent-primary)' }}>{hrAvg} bpm</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Resting: 68–76 bpm</div>
        </BentoCard>
        <BentoCard title="Heart Rate Peak" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums">{hrMax} bpm</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Signal quality: Good</div>
        </BentoCard>

        {/* Row 2: Large SpO2 (6 cols) + Large Heart Rate (6 cols) */}
        <BentoCard title="SpO₂ Time Series" subtitle={`Range: ${range} • Personal baseline: 96%`} className="md:col-span-6 xl:col-span-6">
          <HealthTrendChart
            data={data}
            metric="spo2"
            unit="%"
            label="SpO₂"
            color="var(--chart-spo2)"
            range={range}
            height={175}
            baseline={96}
            alerts={alerts}
            showDataToggle
          />
        </BentoCard>
        <BentoCard title="Heart Rate Time Series" subtitle={`Range: ${range} • Resting range: 68–76 bpm`} className="md:col-span-6 xl:col-span-6">
          <HealthTrendChart
            data={data}
            metric="heartRate"
            unit="bpm"
            label="Heart Rate"
            color="var(--chart-hr)"
            range={range}
            height={175}
            baselineBand={[68, 76]}
            alerts={alerts}
            showDataToggle
          />
        </BentoCard>

        {/* Row 3: Experimental Respiratory Rate (12 cols) */}
        <BentoCard
          title="Respiratory Rate (Experimental Estimate)"
          subtitle="Derived from PPG — not used as an independent alert input"
          className="md:col-span-6 xl:col-span-12"
        >
          <HealthTrendChart
            data={data}
            metric="respRate"
            unit="br/min"
            label="Respiratory Rate"
            color="var(--chart-rr)"
            range={range}
            height={130}
            showDataToggle
          />
        </BentoCard>
      </BentoGrid>
    </div>
  );
}
