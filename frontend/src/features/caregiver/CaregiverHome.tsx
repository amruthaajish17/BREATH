import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, ShieldAlert, CheckCircle2, MessageSquare, Clock, Users, Watch } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { StatusBadge } from '../../shared/StatusBadge';
import { generateTimeWindowSeries } from '../../mocks/data';
import { HealthTrendChart } from '../../shared/HealthTrendChart';
import { BentoCard, BentoGrid, PageHeader } from '../../shared/BentoGrid';

type AlertDetailVariant = 'active' | 'acknowledged' | 'false_alarm' | 'stale' | 'pending';

export function CaregiverHome() {
  const {
    linkedPatients,
    selectedPatientId,
    setSelectedPatientId,
    isStale,
    alerts,
    acknowledgeAlert,
    sendMessage,
  } = useBreathStore();

  const [variantOverride, setVariantOverride] = useState<AlertDetailVariant | null>(null);
  const patient = linkedPatients.find((p) => p.id === selectedPatientId) ?? linkedPatients[0];
  const activeAlert = alerts.find((a) => a.status === 'New') ?? alerts[0];
  const trendData = generateTimeWindowSeries('30m', true);

  const effectiveVariant: AlertDetailVariant =
    variantOverride ??
    (activeAlert?.pendingSync
      ? 'pending'
      : activeAlert?.status === 'False alarm'
      ? 'false_alarm'
      : activeAlert?.status === 'Acknowledged'
      ? 'acknowledged'
      : isStale
      ? 'stale'
      : 'active');

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Monitoring ${patient.name}`}
        subtitle={`${patient.deviceConnected ? 'Watch Connected' : 'Watch Offline'} • Battery ${patient.battery}% • Updated ${new Date(patient.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
        badge={<StatusBadge state={patient.riskState} size="lg" />}
        actions={
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="inline-flex items-center gap-1 rounded-xl border p-1"
          >
            <Users className="h-3.5 w-3.5 ml-2" style={{ color: 'var(--text-secondary)' }} />
            {linkedPatients.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPatientId(p.id)}
                style={{
                  backgroundColor: p.id === patient.id ? 'var(--accent-primary)' : 'transparent',
                  color: p.id === patient.id ? '#FFFFFF' : 'var(--text-secondary)',
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                {p.name}
              </button>
            ))}
          </div>
        }
      />

      {/* M11a State Preview Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span style={{ color: 'var(--text-secondary)' }} className="mr-1">Alert state:</span>
        {(
          [
            ['active', 'Active'],
            ['acknowledged', 'Acknowledged'],
            ['false_alarm', 'False alarm'],
            ['stale', 'Stale'],
            ['pending', 'Pending sync'],
          ] as [AlertDetailVariant, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setVariantOverride(key)}
            style={{
              backgroundColor: effectiveVariant === key ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: effectiveVariant === key ? 'var(--accent-primary)' : 'var(--border-color)',
              color: effectiveVariant === key ? 'var(--accent-primary)' : 'var(--text-secondary)',
            }}
            className="rounded-md border px-2.5 py-1 font-medium"
          >
            {label}
          </button>
        ))}
      </div>

      <BentoGrid>
        {/* Row 1: Active Alert Card (8 cols) + Patient Device & Quick Actions (4 cols) */}
        <BentoCard
          className="md:col-span-6 xl:col-span-8"
          tone={effectiveVariant === 'active' || effectiveVariant === 'pending' ? 'alert' : 'default'}
        >
          {activeAlert && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--status-alert)' }}>
                    <ShieldAlert className="h-4 w-4" />
                    <span>{activeAlert.type} • {effectiveVariant.replace('_', ' ')}</span>
                  </div>
                  <div className={`flex items-baseline gap-6 ${effectiveVariant === 'stale' ? 'opacity-55' : ''}`}>
                    <div className="text-4xl sm:text-5xl font-bold tabular-nums">{patient.spo2 ?? '—'}%</div>
                    <div className="text-2xl font-bold tabular-nums">HR {patient.heartRate ?? '—'} bpm</div>
                  </div>
                  <p className="text-sm font-medium">{activeAlert.reason}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href="tel:+919876543210"
                    style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call {patient.name}
                  </a>
                  {effectiveVariant === 'active' && (
                    <button
                      type="button"
                      onClick={() => acknowledgeAlert(activeAlert.id, 'Henry James (Caregiver)')}
                      style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledge
                    </button>
                  )}
                  <a
                    href="tel:112"
                    style={{ borderColor: 'var(--status-alert-border)', color: 'var(--status-alert)', backgroundColor: 'var(--bg-surface)' }}
                    className="min-h-[42px] inline-flex items-center rounded-xl border px-4 py-2 text-xs font-bold"
                  >
                    Call 112
                  </a>
                </div>
              </div>

              <div className="pt-3 border-t flex flex-wrap items-center gap-2" style={{ borderColor: 'var(--border-color)' }}>
                <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <MessageSquare className="h-3.5 w-3.5" /> Quick reply:
                </span>
                {['On my way', 'Calling you', 'Are you okay?'].map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => sendMessage(qr, 'Caregiver')}
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="rounded-full border px-3 py-1 text-xs font-semibold"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            </div>
          )}
        </BentoCard>

        <BentoCard
          title="Patient Device"
          action={<Watch className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
          className="md:col-span-6 xl:col-span-4"
        >
          <div className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Connectivity</span>
              <span className="font-semibold" style={{ color: patient.deviceConnected ? 'var(--status-ok)' : 'var(--status-offline)' }}>
                {patient.deviceConnected ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Battery</span>
              <span className="font-semibold tabular-nums">{patient.battery}%</span>
            </div>
            <Link to="/caregiver/alerts" className="block pt-2 font-semibold" style={{ color: 'var(--accent-primary)' }}>
              Open Alerts & Messages →
            </Link>
          </div>
        </BentoCard>

        {/* Row 2: 30-min SpO2 Chart (8 cols) + Timeline (4 cols) */}
        <BentoCard title="Recent 30-minute SpO₂" className="md:col-span-6 xl:col-span-8">
          <HealthTrendChart
            data={trendData}
            metric="spo2"
            unit="%"
            label="SpO₂"
            color="var(--chart-spo2)"
            range="30m"
            height={160}
            baseline={96}
            alerts={activeAlert ? [activeAlert] : []}
            showDataToggle
          />
        </BentoCard>

        <BentoCard title="Event Timeline" className="md:col-span-6 xl:col-span-4">
          {activeAlert && (
            <div className="space-y-2 text-xs">
              {activeAlert.timeline.map((ev, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                    <strong style={{ color: 'var(--text-primary)' }}>{ev.step}</strong>
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </BentoCard>
      </BentoGrid>
    </div>
  );
}
