import { useEffect, useState } from 'react';
import { useBreathStore } from '../../store/useBreathStore';
import { generateTimeWindowSeries, type TimeRangeKey } from '../../mocks/data';
import { HealthTrendChart } from '../../shared/HealthTrendChart';
import { BentoCard, BentoGrid, PageHeader } from '../../shared/BentoGrid';
import { breathApi } from '../../lib/api';
import type { VitalReading } from '../../types/breath';

const RANGE_MS: Record<TimeRangeKey, number> = {
  '30m': 30 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
};

export function PatientTrends() {
  const [range, setRange] = useState<TimeRangeKey>('1h');
  const { isOffline, isLiveMode, accessToken, alerts } = useBreathStore();
  const [liveData, setLiveData] = useState<VitalReading[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);

  useEffect(() => {
    if (!isLiveMode || !accessToken || isOffline) return;

    let cancelled = false;

    const loadReadings = async () => {
      try {
        setLoadingLive(true);
        const startIso = new Date(Date.now() - RANGE_MS[range]).toISOString();
        const res = await breathApi.getReadings(accessToken, startIso, 200);
        if (cancelled) return;

        const mapped: VitalReading[] = [...res.items]
          .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime())
          .map((r) => ({
            timestamp: r.recorded_at,
            spo2: r.spo2 !== null ? Math.round(r.spo2) : null,
            heartRate: r.heart_rate !== null ? Math.round(r.heart_rate) : null,
            respRate: null,
            signalQuality: r.spo2 !== null || r.heart_rate !== null ? 'good' : 'no_contact',
          }));

        setLiveData(mapped);
      } catch {
        // Keep last loaded series on transient poll error
      } finally {
        if (!cancelled) setLoadingLive(false);
      }
    };

    void loadReadings();
    const timer = window.setInterval(() => void loadReadings(), 10000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isLiveMode, accessToken, isOffline, range]);

  const data = isLiveMode ? liveData : generateTimeWindowSeries(range, true);

  const spo2Vals = data.map((d) => d.spo2).filter((v): v is number => v !== null);
  const hrVals = data.map((d) => d.heartRate).filter((v): v is number => v !== null);

  const spo2Min = spo2Vals.length ? Math.min(...spo2Vals) : null;
  const spo2Avg = spo2Vals.length ? Math.round(spo2Vals.reduce((a, b) => a + b, 0) / spo2Vals.length) : null;
  const hrMax = hrVals.length ? Math.max(...hrVals) : null;
  const hrAvg = hrVals.length ? Math.round(hrVals.reduce((a, b) => a + b, 0) / hrVals.length) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vital Trends"
        subtitle={
          isLiveMode
            ? `Live ESP32 telemetry (${data.length} reading${data.length === 1 ? '' : 's'} in ${range}${loadingLive ? ' • syncing…' : ''}).`
            : 'Historical physiological measurements. Missing-data gaps are shown explicitly.'
        }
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
          <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--status-ok)' }}>
            {spo2Avg !== null ? `${spo2Avg}%` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Baseline: 96%</div>
        </BentoCard>
        <BentoCard title="SpO₂ Minimum" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums">
            {spo2Min !== null ? `${spo2Min}%` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Selected {range} window</div>
        </BentoCard>
        <BentoCard title="Heart Rate Avg" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
            {hrAvg !== null ? `${hrAvg} bpm` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Resting: 68–76 bpm</div>
        </BentoCard>
        <BentoCard title="Heart Rate Peak" className="md:col-span-3 xl:col-span-3">
          <div className="text-3xl font-bold tabular-nums">
            {hrMax !== null ? `${hrMax} bpm` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {hrVals.length > 0 ? 'Signal quality: Good' : 'Place finger on sensor'}
          </div>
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