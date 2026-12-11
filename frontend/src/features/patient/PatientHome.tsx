import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Battery, Bell, Phone, RefreshCw, ShieldCheck, Watch, Wind } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { generateTimeWindowSeries, type TimeRangeKey } from '../../mocks/data';
import { StatusBadge } from '../../shared/StatusBadge';
import { HealthStatusBanner } from '../../shared/HealthStatusBanner';
import { ActiveAlertPanel } from '../../shared/ActiveAlertPanel';
import { VitalMetricCard } from '../../shared/VitalMetricCard';
import { BentoCard, BentoGrid } from '../../shared/BentoGrid';
import { HealthTrendChart } from '../../shared/HealthTrendChart';
import { ThemedGreetingBanner } from '../../theme/ThemedGreetingBanner';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function PatientHome() {
  const {
    patientName,
    riskState,
    signalQuality,
    isStale,
    isSyncing,
    currentSpo2,
    currentHr,
    currentRespRate,
    lastUpdated,
    device,
    environment,
    alerts,
    linkedCaregivers,
    acknowledgeAlert,
    markFalseAlarm,
    syncNow,
  } = useBreathStore();

  const [overviewRange, setOverviewRange] = useState<TimeRangeKey>('24h');
  const [overviewMetric, setOverviewMetric] = useState<'spo2' | 'heartRate'>('spo2');

  const sparkData = generateTimeWindowSeries('1h', false);
  const overviewData = generateTimeWindowSeries(overviewRange, true);
  const overviewVals = overviewData
    .map((d) => d[overviewMetric])
    .filter((v): v is number => v !== null && v !== undefined);
  const overviewMin = overviewVals.length ? Math.min(...overviewVals) : '—';
  const overviewMax = overviewVals.length ? Math.max(...overviewVals) : '—';
  const overviewAvg = overviewVals.length
    ? Math.round(overviewVals.reduce((a, b) => a + b, 0) / overviewVals.length)
    : '—';
  const availabilityPct = Math.round((overviewVals.length / Math.max(overviewData.length, 1)) * 100);

  const activeAlert = alerts.find((a) => a.status === 'New') ?? alerts[0];
  const activeCount = alerts.filter((a) => a.status === 'New').length;
  const updatedTime = new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const activeCaregiver = linkedCaregivers.find((c) => c.status === 'Accepted');

  return (
    <div className="space-y-4">
      <ThemedGreetingBanner
        title={`${getGreeting()}, ${patientName}`}
        subtitle={
          isStale
            ? `Device offline since ${updatedTime} • Showing last cached readings`
            : `Live monitoring active • Last updated ${updatedTime}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/patient/reports"
              className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
            >
              View Health Reports
            </Link>
            <StatusBadge state={riskState} size="lg" />
          </div>
        }
      />

      {/* ROW 1: Full-width Health Status */}
      {riskState === 'ALERT' && activeAlert ? (
        <ActiveAlertPanel
          alert={activeAlert}
          spo2={currentSpo2}
          heartRate={currentHr}
          onAcknowledge={() => acknowledgeAlert(activeAlert.id)}
          onMarkFalseAlarm={() => markFalseAlarm(activeAlert.id)}
        />
      ) : (
        <HealthStatusBanner
          riskState={riskState}
          personalizationState={device.personalizationState}
          modelVersion={device.modelVersion}
          onAcknowledge={activeAlert ? () => acknowledgeAlert(activeAlert.id) : undefined}
        />
      )}

      {/* 12-Column Bento Grid */}
      <BentoGrid className="gap-4">
        {/* ROW 2: SpO2 (4 cols) + Heart Rate (4 cols) + Resp Rate & Environment stacked (4 cols) */}
        <div className="md:col-span-3 xl:col-span-4 flex flex-col">
          <VitalMetricCard
            title="SpO₂ • Blood Oxygen"
            value={currentSpo2}
            unit="%"
            baseline="Baseline: 96%"
            isStale={isStale}
            signalQuality={signalQuality}
            trendData={sparkData}
            metricKey="spo2"
            chartColor="var(--chart-spo2)"
          />
        </div>

        <div className="md:col-span-3 xl:col-span-4 flex flex-col">
          <VitalMetricCard
            title="Heart Rate"
            value={currentHr}
            unit="bpm"
            baseline="Resting: 68–76 bpm"
            isStale={isStale}
            signalQuality={signalQuality}
            trendData={sparkData}
            metricKey="heartRate"
            chartColor="var(--chart-hr)"
          />
        </div>

        <div className="md:col-span-6 xl:col-span-4 flex flex-col gap-4">
          {/* Compact Respiratory Rate */}
          <BentoCard
            title="Respiratory Rate"
            action={
              <span
                style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                className="rounded px-2 py-0.5 text-[10px] font-semibold"
              >
                Experimental
              </span>
            }
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  {signalQuality === 'no_contact' || currentRespRate === null ? '—' : currentRespRate}
                </span>
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  br/min
                </span>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isStale ? 'Stale' : `Updated ${updatedTime}`}
              </span>
            </div>
          </BentoCard>

          {/* Compact Environment */}
          <BentoCard
            title="Environment"
            action={<Wind className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
            className="flex-1"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="text-xl font-bold tabular-nums">{environment.aqiRelative}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Air quality (rel.)
                </div>
              </div>
              <div className="rounded-xl p-2.5" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="text-xl font-bold tabular-nums">{environment.humidityPercent}%</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Humidity
                </div>
              </div>
            </div>
            <Link
              to="/patient/environment"
              className="mt-3 text-xs font-semibold inline-block"
              style={{ color: 'var(--accent-primary)' }}
            >
              View 72h exposure →
            </Link>
          </BentoCard>
        </div>

        {/* ROW 3: Historical Vital Overview (8 cols) + Connected Watch (4 cols) */}
        <BentoCard
          title="Historical Vital Overview"
          subtitle={`Window: ${overviewRange} • Availability: ${availabilityPct}%`}
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex rounded-lg border p-0.5 text-[11px]" style={{ borderColor: 'var(--border-color)' }}>
                {(['spo2', 'heartRate'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setOverviewMetric(m)}
                    style={{
                      backgroundColor: overviewMetric === m ? 'var(--accent-primary)' : 'transparent',
                      color: overviewMetric === m ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                    className="rounded px-2 py-0.5 font-semibold"
                  >
                    {m === 'spo2' ? 'SpO₂' : 'HR'}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-lg border p-0.5 text-[11px]" style={{ borderColor: 'var(--border-color)' }}>
                {(['30m', '1h', '6h', '24h', '7d'] as TimeRangeKey[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setOverviewRange(r)}
                    style={{
                      backgroundColor: overviewRange === r ? 'var(--accent-soft)' : 'transparent',
                      color: overviewRange === r ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    }}
                    className="rounded px-1.5 py-0.5 font-semibold"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          }
          className="md:col-span-6 xl:col-span-8"
        >
          <HealthTrendChart
            data={overviewData}
            metric={overviewMetric}
            unit={overviewMetric === 'spo2' ? '%' : 'bpm'}
            label={overviewMetric === 'spo2' ? 'SpO₂' : 'Heart Rate'}
            color={overviewMetric === 'spo2' ? 'var(--chart-spo2)' : 'var(--chart-hr)'}
            range={overviewRange}
            height={155}
            baseline={overviewMetric === 'spo2' ? 96 : undefined}
            baselineBand={overviewMetric === 'heartRate' ? [68, 76] : undefined}
            alerts={alerts}
          />
          <div className="mt-2 pt-2 border-t grid grid-cols-4 gap-2 text-xs tabular-nums" style={{ borderColor: 'var(--border-color)' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Min: </span>
              <strong>{overviewMin}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Avg: </span>
              <strong>{overviewAvg}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Max: </span>
              <strong>{overviewMax}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Alerts: </span>
              <strong>{alerts.length}</strong>
            </div>
          </div>
        </BentoCard>

        <BentoCard
          title="Connected Watch"
          action={<Watch className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
          className="md:col-span-6 xl:col-span-4"
        >
          <div className="flex flex-col justify-between flex-1 gap-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">{device.name}</div>
                <div className="text-xs mt-0.5" style={{ color: device.connected ? 'var(--status-ok)' : 'var(--status-offline)' }}>
                  {device.connected ? 'Connected' : 'Disconnected'} • Signal {device.signal}
                </div>
              </div>
              <span className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                Last sync {new Date(device.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Battery className="h-3.5 w-3.5" style={{ color: 'var(--status-ok)' }} /> Battery
                </span>
                <span className="font-bold tabular-nums">{device.battery}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <div className="h-full rounded-full" style={{ width: `${device.battery}%`, backgroundColor: 'var(--status-ok)' }} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => syncNow()}
                disabled={isSyncing}
                style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing' : 'Sync Now'}</span>
              </button>
              <Link to="/patient/device" className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Manage Device →
              </Link>
            </div>
          </div>
        </BentoCard>

        {/* ROW 4: Recent Alerts (6 cols) + Caregiver Network (6 cols) */}
        <BentoCard
          title="Recent Alerts"
          action={<Bell className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
          className="md:col-span-3 xl:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-semibold" style={{ color: activeCount > 0 ? 'var(--status-alert)' : 'var(--text-primary)' }}>
                {activeCount} active alert(s)
              </div>
              {activeAlert && (
                <div style={{ color: 'var(--text-secondary)' }}>
                  Latest: <strong>{activeAlert.type}</strong> ({activeAlert.status}) •{' '}
                  {new Date(activeAlert.onsetTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
            </div>
            <Link to="/patient/alerts" className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
              View All Alerts →
            </Link>
          </div>
        </BentoCard>

        <BentoCard
          title="Caregiver Network"
          action={<ShieldCheck className="h-4 w-4" style={{ color: 'var(--status-ok)' }} />}
          className="md:col-span-3 xl:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {activeCaregiver ? (
              <div className="flex items-center gap-2.5">
                <div
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                  className="flex h-8 w-8 items-center justify-center rounded-full font-bold"
                >
                  {activeCaregiver.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="font-semibold">
                    {activeCaregiver.name}{' '}
                    <span className="font-normal" style={{ color: 'var(--text-secondary)' }}>
                      ({activeCaregiver.relationship})
                    </span>
                  </div>
                  <div style={{ color: 'var(--status-ok)' }}>Primary • Consented</div>
                </div>
              </div>
            ) : (
              <span style={{ color: 'var(--text-secondary)' }}>No active caregiver</span>
            )}

            <div className="flex items-center gap-3">
              <a
                href="tel:+919876543210"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold"
              >
                <Phone className="h-3 w-3" /> Call
              </a>
              <Link to="/patient/contacts" className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Manage Caregivers →
              </Link>
            </div>
          </div>
        </BentoCard>
      </BentoGrid>
    </div>
  );
}
