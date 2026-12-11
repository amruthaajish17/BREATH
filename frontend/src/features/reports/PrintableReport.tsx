import React from 'react';
import { BrandLogo } from '../../shared/BrandLogo';
import type { AggregatedReport } from './reportService';

interface PrintableReportProps {
  report: AggregatedReport;
}

/**
 * Independent clinical A4 print-optimised report.
 * Pure white background, dark navy/black text, subtle blue accents, grayscale-safe.
 */
export const PrintableReport: React.FC<PrintableReportProps> = ({ report }) => {
  const { config } = report;

  const renderMiniTrendSvg = (
    title: string,
    unit: string,
    values: (number | null)[],
    baseline: number,
    yMin: number,
    yMax: number,
    strokeDash?: string
  ) => {
    const w = 520;
    const h = 130;
    const padL = 42;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const toY = (v: number) =>
      padT + plotH - ((Math.min(Math.max(v, yMin), yMax) - yMin) / (yMax - yMin)) * plotH;

    // Build contiguous segments so missing data leaves visible breaks (no interpolation)
    const segments: string[] = [];
    let current = '';
    values.forEach((v, idx) => {
      if (v === null) {
        if (current) {
          segments.push(current);
          current = '';
        }
        return;
      }
      const x = padL + (idx / Math.max(values.length - 1, 1)) * plotW;
      const y = toY(v);
      current += current ? ` L ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    if (current) segments.push(current);

    const baseY = toY(baseline);

    return (
      <div className="border border-slate-300 rounded-lg p-3 bg-white print-break-inside-avoid">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-bold text-slate-900">
            {title} ({unit})
          </span>
          <span className="text-[9px] text-slate-600">
            Dashed line: Personal Baseline ({baseline} {unit}) • Gaps = missing data
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32">
          {/* Y-axis & grid */}
          <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#334155" strokeWidth="1" />
          <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#334155" strokeWidth="1" />
          <text x={6} y={padT + 6} fontSize="9" fill="#334155">{yMax}</text>
          <text x={6} y={h - padB} fontSize="9" fill="#334155">{yMin}</text>
          <text x={padL + plotW / 2} y={h - 6} fontSize="9" textAnchor="middle" fill="#334155">
            Reporting Period ({report.startDate} to {report.endDate})
          </text>

          {/* Baseline reference line */}
          <line
            x1={padL}
            y1={baseY}
            x2={w - padR}
            y2={baseY}
            stroke="#0369A1"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />

          {/* Data segments */}
          {segments.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#0F172A"
              strokeWidth="1.8"
              strokeDasharray={strokeDash}
            />
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div
      id="breath-printable-report"
      className="bg-white text-slate-900 p-8 md:p-10 mx-auto max-w-[210mm] border border-slate-300 shadow-sm space-y-6 font-sans"
    >
      {/* 1. Header */}
      <header className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandLogo size={48} showName={false} />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
              BREATH — Biometric Real-time Early Asthma Threat Handler
            </p>
            <h1 className="text-2xl font-bold text-slate-950 mt-0.5">
              {report.periodType === 'monthly' ? 'Monthly' : report.periodType === 'weekly' ? 'Weekly' : 'Custom'} Respiratory Monitoring Report
            </h1>
          </div>
        </div>
        <div className="text-right text-[10px] text-slate-700 space-y-0.5">
          <p><strong>Report ID:</strong> {report.id}</p>
          <p><strong>Generated:</strong> {new Date(report.generatedAt).toLocaleString()}</p>
          <p><strong>Period:</strong> {report.startDate} to {report.endDate}</p>
          <p><strong>Format:</strong> {report.format === 'concise' ? 'Concise Summary' : 'Detailed Clinical Review'}</p>
        </div>
      </header>

      {/* Demo / Offline Notice */}
      {(report.isDemoData || report.isOfflineCached) && (
        <div className="border border-slate-400 bg-slate-50 px-3 py-2 text-[10px] text-slate-800">
          {report.isOfflineCached && <strong>[OFFLINE CACHED DATA] </strong>}
          {report.isDemoData && <strong>[PREVIEW / DEMO DATASET] </strong>}
          This report reflects authorised records available in the current session.
        </div>
      )}

      {/* 2. Patient Information (no email, phone, or home address) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-slate-300 rounded-lg p-3 text-[10px] print-break-inside-avoid">
        <div>
          <span className="text-slate-500 block">Patient Name</span>
          <strong className="text-slate-950">{report.patientName}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Device</span>
          <strong className="text-slate-950">{report.deviceName}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Monitoring Period</span>
          <strong className="text-slate-950">{report.startDate} – {report.endDate}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Data Availability</span>
          <strong className="text-slate-950">{report.dataAvailabilityPct}% ({report.validPoints}/{report.totalPoints} pts)</strong>
        </div>
      </section>

      {/* 3. Respiratory Monitoring Summary */}
      <section className="space-y-1.5 print-break-inside-avoid">
        <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
          Respiratory Monitoring Summary
        </h2>
        <p className="text-[11px] leading-relaxed text-slate-800">
          During the reporting period ({report.startDate} to {report.endDate}), {report.validPoints} valid physiological assessments were recorded ({report.dataAvailabilityPct}% data availability). Mean SpO2 was {report.avgSpo2 ?? '—'}% (lowest valid: {report.lowestSpo2 ?? '—'}%), mean heart rate was {report.avgHr ?? '—'} bpm, and {report.alertCount} alert incident(s) were logged.
        </p>
      </section>

      {/* 4. Vital Statistics Table */}
      {config.vitalStats && (
        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Vital Statistics
          </h2>
          <table className="w-full text-left text-[10px] border border-slate-300">
            <thead className="bg-slate-100 text-slate-900">
              <tr>
                <th className="p-2 border-b border-slate-300">Parameter</th>
                <th className="p-2 border-b border-slate-300">Min</th>
                <th className="p-2 border-b border-slate-300">Max</th>
                <th className="p-2 border-b border-slate-300">Mean</th>
                <th className="p-2 border-b border-slate-300">Median</th>
                <th className="p-2 border-b border-slate-300">Personal Baseline</th>
                <th className="p-2 border-b border-slate-300">Valid N</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.vitalStats.map((row) => (
                <tr key={row.parameter}>
                  <td className="p-2 font-semibold">
                    {row.parameter} ({row.unit})
                    {row.experimental && (
                      <span className="ml-1 text-[9px] font-normal text-slate-600">[Experimental]</span>
                    )}
                  </td>
                  <td className="p-2 tabular-nums">{row.min ?? '—'}</td>
                  <td className="p-2 tabular-nums">{row.max ?? '—'}</td>
                  <td className="p-2 tabular-nums">{row.mean ?? '—'}</td>
                  <td className="p-2 tabular-nums">{row.median ?? '—'}</td>
                  <td className="p-2">{row.baseline}</td>
                  <td className="p-2 tabular-nums">{row.validCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* 5. Historical Charts */}
      {config.historicalTrends && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Historical Trends
          </h2>
          {renderMiniTrendSvg(
            'SpO2 Trend',
            '%',
            report.series.map((s) => s.spo2),
            96,
            88,
            100
          )}
          {renderMiniTrendSvg(
            'Heart Rate Trend',
            'bpm',
            report.series.map((s) => s.heartRate),
            72,
            50,
            120,
            '3 2'
          )}
        </section>
      )}

      {/* 6. Risk Distribution */}
      {config.riskDistribution && (
        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Risk Distribution (Valid Assessments Only, N = {report.riskDistribution.validAssessedCount})
          </h2>
          <div className="grid grid-cols-3 gap-3 text-[10px]">
            <div className="border border-slate-300 rounded p-2.5">
              <span className="text-slate-600 block">Stable</span>
              <strong className="text-base tabular-nums">{report.riskDistribution.stablePct}%</strong>
            </div>
            <div className="border border-slate-300 rounded p-2.5">
              <span className="text-slate-600 block">Elevated Risk</span>
              <strong className="text-base tabular-nums">{report.riskDistribution.elevatedPct}%</strong>
            </div>
            <div className="border border-slate-300 rounded p-2.5">
              <span className="text-slate-600 block">Alert</span>
              <strong className="text-base tabular-nums">{report.riskDistribution.alertPct}%</strong>
            </div>
          </div>
          <p className="text-[9px] text-slate-600">
            Missing and invalid sensor readings ({report.missingDataPct}%) are excluded from the risk distribution denominator.
          </p>
        </section>
      )}

      {/* 7. Alert Incident History */}
      {config.alertHistory && (
        <section className="space-y-2 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Alert Incident History
          </h2>
          {report.alerts.length === 0 ? (
            <p className="text-[10px] text-slate-600">No alert incidents recorded in this period.</p>
          ) : (
            <table className="w-full text-left text-[9px] border border-slate-300">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2 border-b border-slate-300">Date & Time</th>
                  <th className="p-2 border-b border-slate-300">Reason</th>
                  <th className="p-2 border-b border-slate-300">Readings</th>
                  <th className="p-2 border-b border-slate-300">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.alerts.map((a) => (
                  <tr key={a.id}>
                    <td className="p-2">{new Date(a.onsetTime).toLocaleString()}</td>
                    <td className="p-2">{a.reason}</td>
                    <td className="p-2 tabular-nums">SpO2 {a.spo2 ?? '—'}% · HR {a.heartRate ?? '—'} bpm</td>
                    <td className="p-2">{a.status} (Acknowledgement ≠ clinical resolution)</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* 8. Explainable AI & Environmental Exposure */}
      {config.explainableAi && (
        <section className="space-y-1.5 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Explainable AI (Feature Contributions)
          </h2>
          <p className="text-[10px] text-slate-700">
            Feature contributions (such as SpO2 deviation from personal baseline, heart rate elevation, and environmental humidity) explain model behaviour and do not establish medical causation.
          </p>
        </section>
      )}

      {config.environmentalExposure && (
        <section className="space-y-1.5 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Environmental Exposure
          </h2>
          <p className="text-[10px] text-slate-700">
            Ambient temperature, humidity, and relative air-quality sensor readings are logged for context. Observed associations are not confirmed asthma triggers, and relative air-quality readings are not an official AQI.
          </p>
        </section>
      )}

      {/* 9. Patient-Reported Information */}
      {(config.symptomDiary || config.medicationDiary) && (
        <section className="space-y-1.5 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Patient-Reported Information
          </h2>
          <p className="text-[10px] text-slate-600">
            Self-reported symptom and inhaler diary entries are currently unavailable (diary tracking not yet connected). Wearable-derived measurements remain separate.
          </p>
        </section>
      )}

      {/* 10. Previous Period Comparison */}
      {config.previousComparison && (
        <section className="space-y-1.5 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Comparison with Previous Period
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
            <div className="border border-slate-300 rounded p-2">
              <span className="text-slate-600 block">Average SpO2</span>
              <strong>{report.previousComparison.avgSpo2Delta === null ? 'Unavailable' : report.previousComparison.avgSpo2Delta > 0 ? `Increased (+${report.previousComparison.avgSpo2Delta}%)` : report.previousComparison.avgSpo2Delta < 0 ? `Decreased (${report.previousComparison.avgSpo2Delta}%)` : 'Unchanged'}</strong>
            </div>
            <div className="border border-slate-300 rounded p-2">
              <span className="text-slate-600 block">Average Heart Rate</span>
              <strong>{report.previousComparison.avgHrDelta === null ? 'Unavailable' : report.previousComparison.avgHrDelta > 0 ? `Increased (+${report.previousComparison.avgHrDelta} bpm)` : report.previousComparison.avgHrDelta < 0 ? `Decreased (${report.previousComparison.avgHrDelta} bpm)` : 'Unchanged'}</strong>
            </div>
            <div className="border border-slate-300 rounded p-2">
              <span className="text-slate-600 block">Alert Count</span>
              <strong>{report.previousComparison.alertCountDelta > 0 ? `Increased (+${report.previousComparison.alertCountDelta})` : report.previousComparison.alertCountDelta < 0 ? `Decreased (${report.previousComparison.alertCountDelta})` : 'Unchanged'}</strong>
            </div>
            <div className="border border-slate-300 rounded p-2">
              <span className="text-slate-600 block">Data Availability</span>
              <strong>{report.previousComparison.availabilityDeltaPct > 0 ? `Increased (+${report.previousComparison.availabilityDeltaPct}%)` : report.previousComparison.availabilityDeltaPct < 0 ? `Decreased (${report.previousComparison.availabilityDeltaPct}%)` : 'Unchanged'}</strong>
            </div>
          </div>
        </section>
      )}

      {/* 11. Data Reliability & Technical Info */}
      {config.deviceDiagnostics && (
        <section className="space-y-1.5 print-break-inside-avoid">
          <h2 className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-1">
            Data Reliability & Technical Information
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[9px] text-slate-700">
            <div><strong>Valid Measurements:</strong> {report.validPoints}</div>
            <div><strong>Missing Data:</strong> {report.missingDataPct}%</div>
            <div><strong>Firmware:</strong> {report.firmwareVersion}</div>
            <div><strong>Model Version:</strong> {report.modelVersion}</div>
            <div><strong>Personalisation:</strong> {report.personalizationState}</div>
            <div><strong>Last Sync:</strong> {new Date(report.lastSync).toLocaleString()}</div>
            <div><strong>Pending Records:</strong> {report.pendingRecords}</div>
          </div>
        </section>
      )}

      {/* 12. Pulmonologist's Notes (Blank handwritten section) */}
      <section className="space-y-2 border border-slate-300 rounded-lg p-4 print-break-inside-avoid">
        <h2 className="text-sm font-bold text-slate-950">Pulmonologist’s Notes</h2>
        <div className="grid grid-cols-2 gap-4 text-[10px] text-slate-600 pt-1">
          <div className="border-b border-slate-300 pb-4">Consultation Date:</div>
          <div className="border-b border-slate-300 pb-4">Next Appointment Date:</div>
        </div>
        <div className="border-b border-slate-300 pb-10 text-[10px] text-slate-600">
          Clinical Observations:
        </div>
        <div className="border-b border-slate-300 pb-8 text-[10px] text-slate-600">
          Follow-up Instructions:
        </div>
      </section>

      {/* 13. Mandatory Safety Disclaimer */}
      <footer className="border-t border-slate-300 pt-3 text-[9px] leading-relaxed text-slate-600">
        This report contains wearable-derived physiological and environmental measurements, patient-reported information where available, and experimental machine learning risk estimates. It is intended to support clinical discussion and does not constitute a medical diagnosis, treatment recommendation or emergency monitoring service.
      </footer>
    </div>
  );
};
