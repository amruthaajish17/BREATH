import React, { useMemo, useState } from 'react';
import { Calendar, Eye, FileText, Printer, Trash2 } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { ThemedGreetingBanner } from '../../theme/ThemedGreetingBanner';
import { ThemedCard } from '../../theme/ThemedCard';
import {
  DEFAULT_REPORT_CONFIG,
  generateAggregatedReport,
  type AggregatedReport,
  type ReportFormat,
  type ReportPeriodType,
  type ReportSectionConfig,
} from './reportService';
import { ReportPreview } from './ReportPreview';

const SECTION_OPTIONS: { key: keyof ReportSectionConfig; label: string }[] = [
  { key: 'vitalStats', label: 'Vital statistics' },
  { key: 'historicalTrends', label: 'Historical trends' },
  { key: 'baselineComparison', label: 'Personal baseline comparison' },
  { key: 'riskDistribution', label: 'Risk distribution' },
  { key: 'alertHistory', label: 'Alert history' },
  { key: 'explainableAi', label: 'Explainable AI & SHAP' },
  { key: 'environmentalExposure', label: 'Environmental exposure' },
  { key: 'symptomDiary', label: 'Symptom diary' },
  { key: 'medicationDiary', label: 'Medication & inhaler diary' },
  { key: 'caregiverResponse', label: 'Caregiver response history' },
  { key: 'previousComparison', label: 'Previous period comparison' },
  { key: 'deviceDiagnostics', label: 'Device diagnostics' },
];

export const HealthReportsPage: React.FC = () => {
  const { patientName, device, alerts, isOffline, riskState } = useBreathStore();

  const [periodType, setPeriodType] = useState<ReportPeriodType>('weekly');
  const [format, setFormat] = useState<ReportFormat>('detailed');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-07');
  const [config, setConfig] = useState<ReportSectionConfig>(DEFAULT_REPORT_CONFIG);

  const [history, setHistory] = useState<AggregatedReport[]>([]);
  const [previewReport, setPreviewReport] = useState<AggregatedReport | null>(null);

  const liveDraft = useMemo(
    () =>
      generateAggregatedReport({
        periodType,
        format,
        startDate,
        endDate,
        patientName,
        device,
        alerts,
        isOffline,
        riskState,
        config,
      }),
    [periodType, format, startDate, endDate, patientName, device, alerts, isOffline, riskState, config]
  );

  const handleGenerate = () => {
    const generated = generateAggregatedReport({
      periodType,
      format,
      startDate,
      endDate,
      patientName,
      device,
      alerts,
      isOffline,
      riskState,
      config,
    });
    setHistory((prev) => [generated, ...prev]);
    setPreviewReport(generated);
  };

  if (previewReport) {
    return <ReportPreview report={previewReport} onBack={() => setPreviewReport(null)} />;
  }

  return (
    <div className="space-y-4">
      <ThemedGreetingBanner
        title="Health Reports"
        subtitle="Generate, preview, download, and print structured respiratory monitoring reports for your pulmonologist."
        actions={
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
          >
            <FileText className="w-4 h-4" />
            Generate & Preview Report
          </button>
        }
      />

      {/* Top Bento Row: Period Selector & Summary Metrics */}
      <div className="grid gap-4 lg:grid-cols-12">
        <ThemedCard className="lg:col-span-5 p-5 space-y-4" showIllustration>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Reporting Period</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['weekly', 'monthly', 'custom'] as ReportPeriodType[]).map((pt) => (
              <button
                key={pt}
                type="button"
                onClick={() => {
                  setPeriodType(pt);
                  if (pt === 'monthly') {
                    setStartDate('2026-11-01');
                    setEndDate('2026-11-30');
                  } else if (pt === 'weekly') {
                    setStartDate('2026-12-01');
                    setEndDate('2026-12-07');
                  }
                }}
                className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                  periodType === pt
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                {pt}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Start Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">End Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Selected range: <strong>{startDate}</strong> to <strong>{endDate}</strong>
          </p>
        </ThemedCard>

        <ThemedCard className="lg:col-span-7 p-5 space-y-4">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Period Summary Metrics</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Average SpO2</span>
              <p className="text-xl font-bold tabular-nums mt-0.5">{liveDraft.avgSpo2 ?? '—'}%</p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Lowest Valid SpO2</span>
              <p className="text-xl font-bold tabular-nums mt-0.5">{liveDraft.lowestSpo2 ?? '—'}%</p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Average Heart Rate</span>
              <p className="text-xl font-bold tabular-nums mt-0.5">{liveDraft.avgHr ?? '—'} bpm</p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Recorded Alerts</span>
              <p className="text-xl font-bold tabular-nums mt-0.5">{liveDraft.alertCount}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Data Availability</span>
              <p className="text-xl font-bold tabular-nums mt-0.5">{liveDraft.dataAvailabilityPct}%</p>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Risk Distribution</span>
              <p className="text-xs font-bold mt-1">
                {liveDraft.riskDistribution.stablePct}% Stable · {liveDraft.riskDistribution.elevatedPct}% Elevated
              </p>
            </div>
          </div>
        </ThemedCard>
      </div>

      {/* Report Configuration & Format */}
      <ThemedCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Report Configuration</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Patient identity, reporting period, data reliability, and safety disclaimer are always included.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-1">
            {([
              { id: 'concise', label: 'Concise Summary' },
              { id: 'detailed', label: 'Detailed Clinical Review' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  format === f.id
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {SECTION_OPTIONS.map((opt) => (
            <label
              key={opt.key}
              className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs cursor-pointer"
            >
              <input
                type="checkbox"
                checked={config[opt.key]}
                onChange={() => setConfig((prev) => ({ ...prev, [opt.key]: !prev[opt.key] }))}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span className="text-[var(--text-primary)]">{opt.label}</span>
            </label>
          ))}
        </div>
      </ThemedCard>

      {/* Report History */}
      <ThemedCard className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Report History</h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            Deleting a saved report does not delete underlying health records.
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            No reports generated in this session yet. Click “Generate & Preview Report” above to create one.
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3"
              >
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    {item.periodType.toUpperCase()} Report ({item.startDate} to {item.endDate})
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Generated {new Date(item.generatedAt).toLocaleString()} • {item.dataAvailabilityPct}% completeness
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewReport(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewReport(item);
                      setTimeout(() => window.print(), 150);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistory((prev) => prev.filter((r) => r.id !== item.id))}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--status-alert)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ThemedCard>
    </div>
  );
};
