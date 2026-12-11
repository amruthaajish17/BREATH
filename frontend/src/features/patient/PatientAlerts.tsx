import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Phone,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import type { AlertStatus } from '../../types/breath';
import { generateTimeWindowSeries } from '../../mocks/data';
import { HealthTrendChart } from '../../shared/HealthTrendChart';
import { RiskContributionChart } from '../../shared/RiskContributionChart';
import { ConfirmationDialog } from '../../shared/ConfirmationDialog';
import { BentoCard, BentoGrid, PageHeader } from '../../shared/BentoGrid';

export function PatientAlerts() {
  const {
    role,
    patientName,
    alerts,
    messages,
    isStale,
    acknowledgeAlert,
    markFalseAlarm,
    sendMessage,
  } = useBreathStore();

  const [filter, setFilter] = useState<'All' | AlertStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(alerts[0]?.id ?? '');
  const [showTechnical, setShowTechnical] = useState(false);
  const [confirmFalseAlarmId, setConfirmFalseAlarmId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const filtered = alerts.filter((a) => {
    const matchesFilter = filter === 'All' || a.status === filter;
    const matchesSearch =
      !search.trim() ||
      a.type.toLowerCase().includes(search.toLowerCase()) ||
      a.reason.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const selected = alerts.find((a) => a.id === selectedId) ?? filtered[0] ?? alerts[0];
  const trendData = generateTimeWindowSeries('30m', true);

  const quickReplies =
    role === 'caregiver'
      ? ['On my way', 'Calling you', 'Are you okay?']
      : ["I'm okay", 'Need help', 'Using inhaler now'];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    await sendMessage(draft.trim(), role === 'caregiver' ? 'Caregiver' : 'Patient');
    setDraft('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Alerts & Messages"
        subtitle="Incident details, contributing risk factors, and patient-caregiver coordination."
      />

      <BentoGrid>
        {/* ROW 1, LEFT (8 cols): Active Alert Card */}
        <BentoCard
          className="md:col-span-6 xl:col-span-8"
          tone={selected?.status === 'New' ? 'alert' : 'default'}
        >
          {selected ? (
            <div className="flex flex-col justify-between h-full gap-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    <ShieldAlert
                      className="h-4 w-4"
                      style={{ color: selected.status === 'New' ? 'var(--status-alert)' : 'var(--text-primary)' }}
                    />
                    <span style={{ color: selected.status === 'New' ? 'var(--status-alert)' : 'var(--text-primary)' }}>
                      {selected.type} • {selected.pendingSync ? 'Pending sync' : selected.status}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>• Patient: {patientName}</span>
                  </div>

                  <p className="text-base sm:text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {selected.reason}
                  </p>
                </div>

                <div className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {new Date(selected.onsetTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                  {isStale ? 'Stale' : 'Live'}
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
                <div className="flex items-baseline gap-8">
                  <div>
                    <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                      SpO₂
                    </div>
                    <div className="text-4xl sm:text-5xl font-bold tabular-nums leading-none" style={{ color: 'var(--text-primary)' }}>
                      {selected.spo2 ?? '—'}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Heart Rate
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold tabular-nums leading-none" style={{ color: 'var(--text-primary)' }}>
                      {selected.heartRate ?? '—'} bpm
                    </div>
                  </div>
                </div>

                {/* Role-Specific Actions */}
                <div className="flex flex-wrap gap-2">
                  {role === 'caregiver' ? (
                    <>
                      <a
                        href="tel:+919876543210"
                        style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                      >
                        <Phone className="h-3.5 w-3.5" /> Call {patientName}
                      </a>
                      {selected.status === 'New' && (
                        <button
                          type="button"
                          onClick={() => acknowledgeAlert(selected.id, 'Henry James (Caregiver)')}
                          style={{
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                            backgroundColor: 'var(--bg-surface)',
                          }}
                          className="min-h-[42px] rounded-xl border px-4 py-2 text-xs font-bold"
                        >
                          Acknowledge
                        </button>
                      )}
                      <a
                        href="tel:112"
                        style={{
                          borderColor: 'var(--status-alert-border)',
                          color: 'var(--status-alert)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                        className="min-h-[42px] inline-flex items-center rounded-xl border px-4 py-2 text-xs font-bold"
                      >
                        Call 112
                      </a>
                    </>
                  ) : (
                    <>
                      {selected.status === 'New' && (
                        <>
                          <button
                            type="button"
                            onClick={() => acknowledgeAlert(selected.id, 'Helen (Patient)')}
                            style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                            className="min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold"
                          >
                            Acknowledge Alert
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmFalseAlarmId(selected.id)}
                            style={{
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-primary)',
                              backgroundColor: 'var(--bg-surface)',
                            }}
                            className="min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-semibold"
                          >
                            Mark False Alarm
                          </button>
                        </>
                      )}
                      <a
                        href="tel:+919876543210"
                        style={{
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      >
                        <Phone className="h-3.5 w-3.5" /> Contact Caregiver
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              No alert selected.
            </p>
          )}
        </BentoCard>

        {/* ROW 1, RIGHT (4 cols): Alert Inbox */}
        <BentoCard title="Alert Inbox" className="md:col-span-6 xl:col-span-4" noPadding>
          <div className="px-4 pb-3 border-b space-y-2" style={{ borderColor: 'var(--border-color)' }}>
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search alerts..."
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
                className="w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {(['All', 'New', 'Acknowledged', 'False alarm'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  style={{
                    backgroundColor: filter === f ? 'var(--accent-soft)' : 'transparent',
                    color: filter === f ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold"
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y max-h-[210px] overflow-y-auto" style={{ borderColor: 'var(--border-color)' }}>
            {filtered.map((alert) => {
              const isSelected = selected?.id === alert.id;
              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => setSelectedId(alert.id)}
                  style={{ backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent' }}
                  className="w-full text-left px-4 py-3 transition-colors hover:opacity-90"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      <AlertTriangle
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: alert.status === 'New' ? 'var(--status-alert)' : 'var(--status-watch)' }}
                      />
                      {alert.type}
                    </span>
                    <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {new Date(alert.onsetTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span>SpO₂ {alert.spo2 ?? '—'}%</span>
                    <span
                      style={{ color: alert.status === 'New' ? 'var(--status-alert)' : 'var(--text-muted)' }}
                      className="text-[10px] font-semibold"
                    >
                      {alert.pendingSync ? 'Pending sync' : alert.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </BentoCard>

        {/* ROW 2, LEFT (8 cols): Recent Vital Trends (30-min SpO2) */}
        <BentoCard
          title="Recent Vital Trends (30 minutes)"
          subtitle="Personal baseline: 96% • Gaps shown explicitly"
          className="md:col-span-6 xl:col-span-8"
        >
          <HealthTrendChart
            data={trendData}
            metric="spo2"
            unit="%"
            label="SpO₂"
            color="var(--chart-spo2)"
            range="30m"
            height={160}
            baseline={96}
            alerts={selected ? [selected] : []}
            showDataToggle
          />
        </BentoCard>

        {/* ROW 2–3, RIGHT (4 cols, spans 2 rows): Conversation */}
        <BentoCard
          title={role === 'caregiver' ? patientName : 'Henry James'}
          subtitle={role === 'caregiver' ? 'Linked Patient' : 'Primary Caregiver • Parent'}
          className="md:col-span-6 xl:col-span-4 xl:row-span-2"
          noPadding
        >
          <div className="flex flex-col flex-1 min-h-[380px] max-h-[520px]">
            {/* Scrollable Message History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
              <div className="text-center">
                <span
                  style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                >
                  Today
                </span>
              </div>

              {messages.map((m) => {
                const isOutgoing =
                  (role === 'patient' && m.sender === 'Patient') ||
                  (role === 'caregiver' && m.sender === 'Caregiver');
                const isSystem = m.sender === 'BREATH';

                const bubbleStyle = isSystem
                  ? { backgroundColor: 'var(--msg-system-bg)', color: 'var(--msg-system-text)' }
                  : isOutgoing
                  ? { backgroundColor: 'var(--msg-outgoing-bg)', color: 'var(--msg-outgoing-text)' }
                  : { backgroundColor: 'var(--msg-incoming-bg)', color: 'var(--msg-incoming-text)' };

                return (
                  <div key={m.id} className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}>
                    <div style={bubbleStyle} className="max-w-[85%] rounded-2xl px-3.5 py-2 text-sm">
                      <div className="text-[11px] font-semibold opacity-75 mb-0.5">{m.senderName}</div>
                      <div>{m.text}</div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5">
                        {m.deliveryState === 'Pending sync' ? <Clock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                        {m.deliveryState}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Anchored Composer */}
            <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex flex-wrap gap-1.5">
                {quickReplies.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => sendMessage(qr, role === 'caregiver' ? 'Caregiver' : 'Patient')}
                    style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                    className="rounded-full px-2.5 py-1 text-[11px] font-medium hover:opacity-80"
                  >
                    {qr}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                  className="flex-1 rounded-xl border px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:opacity-90"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </BentoCard>

        {/* ROW 3, LEFT (4 cols): Risk Contributions */}
        <BentoCard
          title="What contributed to this alert?"
          subtitle="Estimated factors (not a medical diagnosis)"
          className="md:col-span-3 xl:col-span-4"
        >
          {selected && (
            <div className="space-y-3">
              <RiskContributionChart factors={selected.explanations} />

              <button
                type="button"
                onClick={() => setShowTechnical((s) => !s)}
                style={{ color: 'var(--accent-primary)' }}
                className="inline-flex items-center gap-1 text-xs font-semibold"
              >
                <span>Technical explanation</span>
                {showTechnical ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              {showTechnical && (
                <div
                  style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                  className="rounded-lg p-3 text-xs space-y-1"
                >
                  <div>TreeSHAP attribution • Random Forest (Personal v2.3)</div>
                  {selected.explanations.map((e) => (
                    <div key={e.feature} className="flex justify-between tabular-nums">
                      <span>{e.feature}</span>
                      <span>{e.contribution >= 0 ? `+${e.contribution.toFixed(2)}` : e.contribution.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </BentoCard>

        {/* ROW 3, CENTRE (4 cols): Event Timeline */}
        <BentoCard
          title="Event Timeline"
          subtitle={selected ? `Escalation Tier ${selected.tierReached}` : undefined}
          className="md:col-span-3 xl:col-span-4"
        >
          {selected && (
            <ol className="relative border-l ml-2 space-y-3" style={{ borderColor: 'var(--border-color)' }}>
              {selected.timeline.map((ev, i) => (
                <li key={i} className="ml-4">
                  <span
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="absolute -left-1.5 mt-1 h-2.5 w-2.5 rounded-full"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {ev.step}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {ev.detail && (
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {ev.detail}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </BentoCard>
      </BentoGrid>

      <ConfirmationDialog
        open={Boolean(confirmFalseAlarmId)}
        title="Mark Alert as False Alarm"
        description="This records that no asthma symptoms occurred and helps recalibrate your personal thresholds. Recorded sensor readings are never deleted."
        confirmLabel="Confirm False Alarm"
        onConfirm={() => {
          if (confirmFalseAlarmId) markFalseAlarm(confirmFalseAlarmId);
          setConfirmFalseAlarmId(null);
        }}
        onCancel={() => setConfirmFalseAlarmId(null)}
      />
    </div>
  );
}
