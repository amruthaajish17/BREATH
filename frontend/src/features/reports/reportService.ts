import { generateTimeWindowSeries } from '../../mocks/data';
import type { AlertIncident, DeviceStatus, RiskState, VitalReading } from '../../types/breath';

export type ReportPeriodType = 'weekly' | 'monthly' | 'custom';
export type ReportFormat = 'concise' | 'detailed';

export interface ReportSectionConfig {
  vitalStats: boolean;
  historicalTrends: boolean;
  baselineComparison: boolean;
  riskDistribution: boolean;
  alertHistory: boolean;
  explainableAi: boolean;
  environmentalExposure: boolean;
  symptomDiary: boolean;
  medicationDiary: boolean;
  caregiverResponse: boolean;
  previousComparison: boolean;
  deviceDiagnostics: boolean;
}

export const DEFAULT_REPORT_CONFIG: ReportSectionConfig = {
  vitalStats: true,
  historicalTrends: true,
  baselineComparison: true,
  riskDistribution: true,
  alertHistory: true,
  explainableAi: true,
  environmentalExposure: true,
  symptomDiary: false,
  medicationDiary: false,
  caregiverResponse: true,
  previousComparison: true,
  deviceDiagnostics: true,
};

export interface VitalStatRow {
  parameter: string;
  unit: string;
  min: number | null;
  max: number | null;
  mean: number | null;
  median: number | null;
  baseline: string;
  validCount: number;
  experimental?: boolean;
}

export interface AggregatedReport {
  id: string;
  generatedAt: string;
  periodType: ReportPeriodType;
  format: ReportFormat;
  startDate: string;
  endDate: string;
  patientName: string;
  deviceName: string;
  firmwareVersion: string;
  modelVersion: string;
  personalizationState: string;
  lastSync: string;
  pendingRecords: number;
  isOfflineCached: boolean;
  isDemoData: boolean;
  totalPoints: number;
  validPoints: number;
  dataAvailabilityPct: number;
  missingDataPct: number;
  avgSpo2: number | null;
  lowestSpo2: number | null;
  avgHr: number | null;
  alertCount: number;
  riskDistribution: {
    stablePct: number;
    elevatedPct: number;
    alertPct: number;
    validAssessedCount: number;
  };
  vitalStats: VitalStatRow[];
  series: VitalReading[];
  alerts: AlertIncident[];
  previousComparison: {
    avgSpo2Delta: number | null;
    avgHrDelta: number | null;
    alertCountDelta: number;
    availabilityDeltaPct: number;
  };
  config: ReportSectionConfig;
}

function calcStats(values: number[]): { min: number | null; max: number | null; mean: number | null; median: number | null } {
  if (values.length === 0) return { min: null, max: null, mean: null, median: null };
  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const mean = Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 !== 0
      ? sorted[mid]
      : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
  return { min, max, mean, median };
}

export function buildReportFilename(
  periodType: ReportPeriodType,
  startDate: string,
  endDate: string
): string {
  if (periodType === 'monthly') {
    return `BREATH_Monthly_Report_${startDate.slice(0, 7)}.pdf`;
  }
  return `BREATH_Weekly_Report_${startDate}_to_${endDate}.pdf`;
}

export function generateAggregatedReport(params: {
  periodType: ReportPeriodType;
  format: ReportFormat;
  startDate: string;
  endDate: string;
  patientName: string;
  device: DeviceStatus;
  alerts: AlertIncident[];
  isOffline: boolean;
  riskState: RiskState;
  config: ReportSectionConfig;
}): AggregatedReport {
  const series = generateTimeWindowSeries('7d');
  const validSeries = series.filter((p) => p.spo2 !== null && p.heartRate !== null);

  const spo2Vals = validSeries.map((p) => p.spo2 as number);
  const hrVals = validSeries.map((p) => p.heartRate as number);
  const rrVals = validSeries
    .map((p) => p.respRate)
    .filter((v): v is number => v !== null && v !== undefined);

  const spo2Stats = calcStats(spo2Vals);
  const hrStats = calcStats(hrVals);
  const rrStats = calcStats(rrVals);

  const totalPoints = series.length;
  const validPoints = validSeries.length;
  const dataAvailabilityPct = totalPoints > 0 ? Math.round((validPoints / totalPoints) * 100) : 0;
  const missingDataPct = 100 - dataAvailabilityPct;

  // Risk distribution excludes missing/invalid assessments
  let stableCount = 0;
  let elevatedCount = 0;
  let alertCountInSeries = 0;
  validSeries.forEach((p) => {
    const s = p.spo2 as number;
    if (s < 92) alertCountInSeries += 1;
    else if (s < 95) elevatedCount += 1;
    else stableCount += 1;
  });
  const startMs = new Date(`${params.startDate}T00:00:00`).getTime();
  const endMs = new Date(`${params.endDate}T23:59:59.999`).getTime();
  const filteredAlerts = params.alerts.filter((a) => {
    const t = new Date(a.onsetTime).getTime();
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  });

  const denom = Math.max(validPoints, 1);

  return {
    id: `BR-${Date.now().toString(36).toUpperCase()}`,
    generatedAt: new Date().toISOString(),
    periodType: params.periodType,
    format: params.format,
    startDate: params.startDate,
    endDate: params.endDate,
    patientName: params.patientName,
    deviceName: params.device.name,
    firmwareVersion: params.device.firmwareVersion,
    modelVersion: params.device.modelVersion,
    personalizationState: params.device.personalizationState,
    lastSync: params.device.lastSync,
    pendingRecords: params.device.pendingRecords,
    isOfflineCached: params.isOffline,
    isDemoData: true,
    totalPoints,
    validPoints,
    dataAvailabilityPct,
    missingDataPct,
    avgSpo2: spo2Stats.mean,
    lowestSpo2: spo2Stats.min,
    avgHr: hrStats.mean,
    alertCount: filteredAlerts.length,
    riskDistribution: {
      stablePct: Math.round((stableCount / denom) * 100),
      elevatedPct: Math.round((elevatedCount / denom) * 100),
      alertPct: Math.round((alertCountInSeries / denom) * 100),
      validAssessedCount: validPoints,
    },
    vitalStats: [
      {
        parameter: 'SpO2',
        unit: '%',
        ...spo2Stats,
        baseline: '96%',
        validCount: spo2Vals.length,
      },
      {
        parameter: 'Heart Rate',
        unit: 'bpm',
        ...hrStats,
        baseline: '72 bpm',
        validCount: hrVals.length,
      },
      {
        parameter: 'Respiratory Rate',
        unit: 'breaths/min',
        ...rrStats,
        baseline: '16 breaths/min',
        validCount: rrVals.length,
        experimental: true,
      },
    ],
    series,
    alerts: filteredAlerts,
    previousComparison: {
      avgSpo2Delta: spo2Stats.mean !== null ? Number((spo2Stats.mean - 95.8).toFixed(1)) : null,
      avgHrDelta: hrStats.mean !== null ? Number((hrStats.mean - 73.2).toFixed(1)) : null,
      alertCountDelta: filteredAlerts.length - 1,
      availabilityDeltaPct: dataAvailabilityPct - 94,
    },
    config: params.config,
  };
}
