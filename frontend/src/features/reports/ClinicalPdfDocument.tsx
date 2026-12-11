import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Svg,
  Line,
  Path,
} from '@react-pdf/renderer';
import type { AggregatedReport } from './reportService';

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#FFFFFF',
    color: '#172B3A',
    paddingTop: 52,
    paddingBottom: 56,
    paddingHorizontal: 52,
    fontSize: 10,
    fontFamily: 'Helvetica',
  },
  runningHeader: {
    position: 'absolute',
    top: 22,
    left: 52,
    right: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 0.75,
    borderBottomColor: '#D4DEE7',
    paddingBottom: 6,
    fontSize: 8,
    color: '#475569',
  },
  footer: {
    position: 'absolute',
    bottom: 22,
    left: 52,
    right: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 0.75,
    borderTopColor: '#D4DEE7',
    paddingTop: 6,
    fontSize: 8,
    color: '#475569',
  },
  letterhead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1.5,
    borderBottomColor: '#102A43',
    paddingBottom: 10,
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#102A43',
  },
  brandSub: {
    fontSize: 8.5,
    color: '#1479C9',
    marginTop: 2,
  },
  metaRight: {
    textAlign: 'right',
    fontSize: 8.5,
    color: '#475569',
  },
  reportTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 3,
  },
  reportPeriod: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 10,
  },
  demoBadge: {
    backgroundColor: '#F0F4F8',
    borderWidth: 0.75,
    borderColor: '#102A43',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 12,
    fontSize: 8.5,
    color: '#102A43',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#102A43',
    borderBottomWidth: 0.75,
    borderBottomColor: '#D4DEE7',
    paddingBottom: 3,
    marginTop: 14,
    marginBottom: 8,
  },
  twoColGrid: {
    flexDirection: 'row',
    borderWidth: 0.75,
    borderColor: '#D4DEE7',
    padding: 8,
    marginBottom: 10,
  },
  colHalf: {
    width: '50%',
    paddingRight: 8,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 3,
    fontSize: 9,
  },
  infoLabel: {
    width: 105,
    color: '#475569',
  },
  infoValue: {
    flex: 1,
    fontWeight: 'bold',
    color: '#172B3A',
  },
  strip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#D4DEE7',
    paddingVertical: 8,
    marginBottom: 10,
  },
  stripItem: {
    flex: 1,
    paddingHorizontal: 6,
    borderRightWidth: 0.75,
    borderRightColor: '#D4DEE7',
  },
  stripItemLast: {
    flex: 1,
    paddingHorizontal: 6,
  },
  stripLabel: {
    fontSize: 8,
    color: '#475569',
    marginBottom: 2,
  },
  stripValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#102A43',
  },
  paragraph: {
    fontSize: 10,
    lineHeight: 1.45,
    color: '#172B3A',
    marginBottom: 6,
  },
  table: {
    borderWidth: 0.75,
    borderColor: '#D4DEE7',
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F0F4F8',
    borderBottomWidth: 0.75,
    borderBottomColor: '#D4DEE7',
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 8.5,
    fontWeight: 'bold',
    color: '#102A43',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#D4DEE7',
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 8.5,
    color: '#172B3A',
  },
  chartBox: {
    borderWidth: 0.75,
    borderColor: '#D4DEE7',
    padding: 8,
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 4,
  },
  chartCaption: {
    fontSize: 8.5,
    color: '#475569',
    marginTop: 4,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 16,
    borderWidth: 0.75,
    borderColor: '#D4DEE7',
    marginVertical: 6,
  },
  ruledLine: {
    borderBottomWidth: 0.75,
    borderBottomColor: '#94A3B8',
    height: 20,
    marginBottom: 4,
  },
  disclaimer: {
    marginTop: 14,
    paddingTop: 8,
    borderTopWidth: 0.75,
    borderTopColor: '#D4DEE7',
    fontSize: 8,
    lineHeight: 1.4,
    color: '#475569',
  },
});

const RunningHeader: React.FC<{ report: AggregatedReport }> = ({ report }) => (
  <View style={styles.runningHeader} fixed>
    <Text>BREATH | Respiratory Monitoring Report</Text>
    <Text>
      {report.patientName} • {report.startDate} to {report.endDate}
    </Text>
  </View>
);

const PageFooter: React.FC<{ reportId: string }> = ({ reportId }) => (
  <View style={styles.footer} fixed>
    <Text>Confidential • Patient Health Information</Text>
    <Text>{reportId}</Text>
    <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
  </View>
);

const VectorTrendChart: React.FC<{
  title: string;
  unit: string;
  values: (number | null)[];
  baseline: number;
  yMin: number;
  yMax: number;
  startDate: string;
  endDate: string;
  dashed?: boolean;
}> = ({ title, unit, values, baseline, yMin, yMax, startDate, endDate, dashed }) => {
  const w = 480;
  const h = 135;
  const padL = 38;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toY = (v: number) =>
    padT + plotH - ((Math.min(Math.max(v, yMin), yMax) - yMin) / (yMax - yMin)) * plotH;

  const segments: string[] = [];
  let cur = '';
  values.forEach((v, idx) => {
    if (v === null) {
      if (cur) {
        segments.push(cur);
        cur = '';
      }
      return;
    }
    const x = padL + (idx / Math.max(values.length - 1, 1)) * plotW;
    const y = toY(v);
    cur += cur ? ` L ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  if (cur) segments.push(cur);

  const yTicks = [yMin, Math.round((yMin + yMax) / 2), yMax];
  const baseY = toY(baseline);

  return (
    <View style={styles.chartBox} wrap={false}>
      <Text style={styles.chartTitle}>
        {title} ({unit})
      </Text>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {yTicks.map((tick) => {
          const ty = toY(tick);
          return (
            <Line
              key={tick}
              x1={padL}
              y1={ty}
              x2={w - padR}
              y2={ty}
              stroke="#E2E8F0"
              strokeWidth={0.75}
            />
          );
        })}
        <Line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#475569" strokeWidth={1} />
        <Line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#475569" strokeWidth={1} />
        <Line
          x1={padL}
          y1={baseY}
          x2={w - padR}
          y2={baseY}
          stroke="#1479C9"
          strokeWidth={1.2}
          strokeDasharray="4 3"
        />
        {segments.map((d, i) => (
          <Path
            key={i}
            d={d}
            fill="none"
            stroke="#102A43"
            strokeWidth={1.6}
            strokeDasharray={dashed ? '3 2' : undefined}
          />
        ))}
      </Svg>
      <Text style={styles.chartCaption}>
        Y-axis: {yMin}–{yMax} {unit} • Dashed blue line: Personal Baseline ({baseline} {unit}) • Period: {startDate} to {endDate} • Gaps indicate missing sensor readings.
      </Text>
    </View>
  );
};

export const ClinicalPdfDocument: React.FC<{ report: AggregatedReport }> = ({ report }) => {
  const titlePrefix =
    report.periodType === 'monthly'
      ? 'Monthly'
      : report.periodType === 'weekly'
        ? 'Weekly'
        : 'Custom';

  return (
    <Document title={`BREATH ${titlePrefix} Respiratory Monitoring Report`}>
      {/* PAGE 1: Respiratory Monitoring Summary */}
      <Page size="A4" style={styles.page}>
        <View style={styles.letterhead}>
          <View>
            <Text style={styles.brandTitle}>BREATH</Text>
            <Text style={styles.brandSub}>
              Biometric Real-time Early Asthma Threat Handler
            </Text>
          </View>
          <View style={styles.metaRight}>
            <Text>Report ID: {report.id}</Text>
            <Text>Generated: {new Date(report.generatedAt).toLocaleDateString()}</Text>
          </View>
        </View>

        <Text style={styles.reportTitle}>{titlePrefix} Respiratory Monitoring Report</Text>
        <Text style={styles.reportPeriod}>
          Reporting Period: {report.startDate} to {report.endDate}
        </Text>

        {report.isDemoData && (
          <View style={styles.demoBadge}>
            <Text>
              DEMONSTRATION DATA — Generated from simulated/preview session records.
            </Text>
          </View>
        )}

        <Text style={styles.sectionHeading}>Patient & Device Information</Text>
        <View style={styles.twoColGrid}>
          <View style={styles.colHalf}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Patient Name:</Text>
              <Text style={styles.infoValue}>{report.patientName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Monitoring Device:</Text>
              <Text style={styles.infoValue}>{report.deviceName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Reporting Period:</Text>
              <Text style={styles.infoValue}>
                {report.startDate} – {report.endDate}
              </Text>
            </View>
          </View>
          <View style={styles.colHalf}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Generated Date:</Text>
              <Text style={styles.infoValue}>
                {new Date(report.generatedAt).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Monitoring Coverage:</Text>
              <Text style={styles.infoValue}>{report.dataAvailabilityPct}%</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Valid Assessments:</Text>
              <Text style={styles.infoValue}>
                {report.validPoints} / {report.totalPoints}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.strip}>
          <View style={styles.stripItem}>
            <Text style={styles.stripLabel}>Mean SpO2</Text>
            <Text style={styles.stripValue}>{report.avgSpo2 ?? '—'}%</Text>
          </View>
          <View style={styles.stripItem}>
            <Text style={styles.stripLabel}>Lowest Valid SpO2</Text>
            <Text style={styles.stripValue}>{report.lowestSpo2 ?? '—'}%</Text>
          </View>
          <View style={styles.stripItem}>
            <Text style={styles.stripLabel}>Mean Heart Rate</Text>
            <Text style={styles.stripValue}>{report.avgHr ?? '—'} bpm</Text>
          </View>
          <View style={styles.stripItem}>
            <Text style={styles.stripLabel}>Recorded Alerts</Text>
            <Text style={styles.stripValue}>{report.alertCount}</Text>
          </View>
          <View style={styles.stripItemLast}>
            <Text style={styles.stripLabel}>Data Availability</Text>
            <Text style={styles.stripValue}>{report.dataAvailabilityPct}%</Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>Monitoring Summary</Text>
        <Text style={styles.paragraph}>
          During the reporting period ({report.startDate} to {report.endDate}), {report.validPoints} valid physiological assessments were recorded ({report.dataAvailabilityPct}% data availability). Mean SpO2 was {report.avgSpo2 ?? '—'}% (lowest valid: {report.lowestSpo2 ?? '—'}%), mean heart rate was {report.avgHr ?? '—'} bpm, and {report.alertCount} alert incident(s) occurred within the selected date boundaries.
        </Text>

        {report.config.vitalStats && (
          <View wrap={false}>
            <Text style={styles.sectionHeading}>Vital Statistics</Text>
            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={{ width: '26%' }}>Parameter</Text>
                <Text style={{ width: '10%' }}>Min</Text>
                <Text style={{ width: '10%' }}>Max</Text>
                <Text style={{ width: '10%' }}>Mean</Text>
                <Text style={{ width: '10%' }}>Median</Text>
                <Text style={{ width: '20%' }}>Baseline</Text>
                <Text style={{ width: '14%' }}>Valid N</Text>
              </View>
              {report.vitalStats.map((row) => (
                <View key={row.parameter} style={styles.tableRow}>
                  <Text style={{ width: '26%' }}>
                    {row.parameter} ({row.unit}){row.experimental ? ' *' : ''}
                  </Text>
                  <Text style={{ width: '10%' }}>{row.min ?? '—'}</Text>
                  <Text style={{ width: '10%' }}>{row.max ?? '—'}</Text>
                  <Text style={{ width: '10%' }}>{row.mean ?? '—'}</Text>
                  <Text style={{ width: '10%' }}>{row.median ?? '—'}</Text>
                  <Text style={{ width: '20%' }}>{row.baseline}</Text>
                  <Text style={{ width: '14%' }}>{row.validCount}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 8, color: '#475569' }}>
              * Respiratory rate is an experimental measurement.
            </Text>
          </View>
        )}

        <PageFooter reportId={report.id} />
      </Page>

      {/* PAGE 2: Physiological & Environmental Trends */}
      {report.config.historicalTrends && (
        <Page size="A4" style={styles.page}>
          <RunningHeader report={report} />
          <Text style={styles.sectionHeading}>Physiological Trends</Text>
          <VectorTrendChart
            title="Blood Oxygen Saturation (SpO2)"
            unit="%"
            values={report.series.map((s) => s.spo2)}
            baseline={96}
            yMin={88}
            yMax={100}
            startDate={report.startDate}
            endDate={report.endDate}
          />
          <VectorTrendChart
            title="Heart Rate"
            unit="bpm"
            values={report.series.map((s) => s.heartRate)}
            baseline={72}
            yMin={50}
            yMax={120}
            startDate={report.startDate}
            endDate={report.endDate}
            dashed
          />
          <PageFooter reportId={report.id} />
        </Page>
      )}

      {/* PAGE 3: Risk Assessment, Alert History & Clinical Review */}
      <Page size="A4" style={styles.page}>
        <RunningHeader report={report} />

        {report.config.riskDistribution && (
          <View wrap={false}>
            <Text style={styles.sectionHeading}>
              Risk Distribution (Valid Assessments N = {report.riskDistribution.validAssessedCount})
            </Text>
            <View style={styles.stackedBar}>
              <View
                style={{
                  width: `${report.riskDistribution.stablePct}%`,
                  backgroundColor: '#087F5B',
                }}
              />
              <View
                style={{
                  width: `${report.riskDistribution.elevatedPct}%`,
                  backgroundColor: '#A65F00',
                }}
              />
              <View
                style={{
                  width: `${report.riskDistribution.alertPct}%`,
                  backgroundColor: '#B91C1C',
                }}
              />
            </View>
            <Text style={styles.paragraph}>
              Stable: {report.riskDistribution.stablePct}% • Elevated Risk: {report.riskDistribution.elevatedPct}% • Alert: {report.riskDistribution.alertPct}%. Missing/invalid readings ({report.missingDataPct}%) are excluded from the denominator.
            </Text>
          </View>
        )}

        {report.config.alertHistory && (
          <View wrap={false}>
            <Text style={styles.sectionHeading}>Alert Incident History</Text>
            {report.alerts.length === 0 ? (
              <Text style={styles.paragraph}>
                No alert incidents recorded within {report.startDate} to {report.endDate}.
              </Text>
            ) : (
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={{ width: '16%' }}>ID</Text>
                  <Text style={{ width: '24%' }}>Date & Time</Text>
                  <Text style={{ width: '30%' }}>Reason</Text>
                  <Text style={{ width: '30%' }}>Status</Text>
                </View>
                {report.alerts.map((a) => (
                  <View key={a.id} style={styles.tableRow}>
                    <Text style={{ width: '16%' }}>{a.id}</Text>
                    <Text style={{ width: '24%' }}>{new Date(a.onsetTime).toLocaleString()}</Text>
                    <Text style={{ width: '30%' }}>{a.reason}</Text>
                    <Text style={{ width: '30%' }}>{a.status} (Ack ≠ resolution)</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View wrap={false}>
          <Text style={styles.sectionHeading}>Pulmonologist’s Notes</Text>
          <Text style={{ fontSize: 9, color: '#475569', marginBottom: 8 }}>
            Consultation date: __________________________     Next appointment: __________________________
          </Text>
          <Text style={{ fontSize: 9, color: '#475569', marginBottom: 2 }}>Clinical observations:</Text>
          <View style={styles.ruledLine} />
          <View style={styles.ruledLine} />
          <View style={styles.ruledLine} />
          <View style={styles.ruledLine} />
          <Text style={{ fontSize: 9, color: '#475569', marginTop: 6, marginBottom: 2 }}>
            Follow-up instructions:
          </Text>
          <View style={styles.ruledLine} />
          <View style={styles.ruledLine} />
          <View style={styles.ruledLine} />
          <Text style={{ fontSize: 9, color: '#475569', marginTop: 8 }}>
            Clinician signature (optional): __________________________
          </Text>
        </View>

        <Text style={styles.disclaimer}>
          This report contains wearable-derived physiological and environmental measurements, patient-reported information where available, and experimental machine learning risk estimates. It is intended to support clinical discussion and does not constitute a medical diagnosis, treatment recommendation or emergency monitoring service.
        </Text>

        <PageFooter reportId={report.id} />
      </Page>
    </Document>
  );
};
