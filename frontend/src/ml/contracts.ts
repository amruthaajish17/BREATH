export interface CompactFeatureSpec {
  index: number;
  name:
    | 'hr_mean'
    | 'hr_min'
    | 'hr_max'
    | 'temperature'
    | 'humidity'
    | 'pressure'
    | 'pm2_5'
    | 'aqi'
    | 'pef_pct_personal_best'
    | 'pef_pct_roll3_mean'
    | 'total_relief_puffs'
    | 'total_steps';
  units: string;
  description: string;
}

/**
 * Exact 12-feature contract from export/feature_order.json & export/risk_model.h
 * Note: SpO2, respiratory rate, and VOC are NOT inputs to this compact model.
 */
export const COMPACT_FEATURE_ORDER: CompactFeatureSpec[] = [
  { index: 0, name: 'hr_mean', units: 'bpm', description: 'Daily mean heart rate' },
  { index: 1, name: 'hr_min', units: 'bpm', description: 'Daily minimum heart rate' },
  { index: 2, name: 'hr_max', units: 'bpm', description: 'Daily maximum heart rate' },
  { index: 3, name: 'temperature', units: 'degC', description: 'Ambient temperature' },
  { index: 4, name: 'humidity', units: 'percent', description: 'Relative humidity' },
  { index: 5, name: 'pressure', units: 'hPa', description: 'Barometric pressure' },
  { index: 6, name: 'pm2_5', units: 'ug/m3', description: 'Fine particulate matter' },
  { index: 7, name: 'aqi', units: 'index (1-5)', description: 'Air Quality Index' },
  { index: 8, name: 'pef_pct_personal_best', units: 'percent', description: 'PEF as % of personal best' },
  { index: 9, name: 'pef_pct_roll3_mean', units: 'percent', description: '3-day rolling mean PEF %' },
  { index: 10, name: 'total_relief_puffs', units: 'count', description: 'Daily relief inhaler puff count' },
  { index: 11, name: 'total_steps', units: 'count', description: 'Daily step count' },
];

export interface DailyFeatureVector {
  date: string;
  hr_mean: number | null;
  hr_min: number | null;
  hr_max: number | null;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
  pm2_5: number | null;
  aqi: number | null;
  pef_pct_personal_best: number | null;
  pef_pct_roll3_mean: number | null;
  total_relief_puffs: number | null;
  total_steps: number | null;
}

export interface NextDayRiskPrediction {
  predictionId: string;
  modelVersion: string;
  predictedAt: string;
  targetDate: string;
  riskScore: number | null;
  riskLabel: 'Low' | 'Moderate' | 'Elevated' | 'Unavailable';
  featureVector: DailyFeatureVector;
  status: 'ready' | 'pending_backend' | 'insufficient_data';
}

export interface ModelExplanation {
  predictionId: string;
  modelVersion: string;
  predictedAt: string;
  plainLanguageSummary: string;
  attributions: {
    featureName: CompactFeatureSpec['name'];
    value: number | null;
    contribution: number;
  }[];
}

export interface PatientCalibrationParams {
  patientId: string;
  populationModelVersion: string;
  parameterVersion: string;
  observationCount: number;
  calibrationState: 'Unconfigured' | 'Calibrating' | 'Personalised';
  recalibrationMethod: 'Logistic / Platt Scaling (Backend)' | 'Unavailable';
  syncStatus: 'Synced' | 'Pending Sync' | 'Offline';
  personalBestPefLpm: number | null;
}

export interface JournalEntry {
  id: string;
  timestamp: string;
  pefLpm: number | null;
  pefSource: 'manual_journal' | 'digital_spirometer';
  reliefPuffs: number;
  inhalerSource: 'manual_journal' | 'smart_inhaler';
  symptoms: string[];
  triggers: string[];
  notes: string;
}

export function toOrderedCompactArray(v: DailyFeatureVector): (number | null)[] {
  return COMPACT_FEATURE_ORDER.map((spec) => v[spec.name]);
}
