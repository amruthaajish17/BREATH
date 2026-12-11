import type {
  AlertIncident,
  DeviceStatus,
  EmergencyContact,
  EnvironmentReading,
  MessageItem,
  VitalReading,
} from '../types/breath';

export const MOCK_DEVICE: DeviceStatus = {
  name: 'BREATH Watch S3',
  connected: true,
  battery: 82,
  signal: 'Good',
  firmwareVersion: 'v1.2.0',
  modelVersion: 'Personal v2.3',
  personalizationState: 'Calibrated (7d EWMA)',
  lastSync: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
  pendingRecords: 0,
  bufferUsedPercent: 34,
  bufferUsedKB: 420,
  wifiConnected: true,
  wifiSsid: "Helen's Home",
};

export const MOCK_ENVIRONMENT: EnvironmentReading = {
  aqiRelative: 72,
  temperatureC: 36.5,
  humidityPercent: 48,
  source: 'MQ135 + DHT22 (Wrist Relative)',
  timestamp: new Date().toISOString(),
};

export const MOCK_CONTACTS: EmergencyContact[] = [
  {
    id: 'c-1',
    name: 'Henry James',
    relationship: 'Parent / Primary Caregiver',
    phone: '+91 98765 43210',
    email: 'henry.james@example.com',
    priority: 'Primary',
    channels: ['push', 'email'],
  },
  {
    id: 'c-2',
    name: 'John Doe',
    relationship: 'Family / Secondary',
    phone: '+91 98765 12345',
    email: 'john.doe@example.com',
    priority: 'Secondary',
    channels: ['push', 'sms'],
  },
];

export const MOCK_ALERTS: AlertIncident[] = [
  {
    id: 'alt-101',
    type: 'Low SpO2',
    reason: 'SpO2 dropped to 92% (below personal baseline 96%)',
    spo2: 92,
    heartRate: 88,
    onsetTime: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    status: 'New',
    tierReached: 2,
    explanations: [
      { feature: 'spo2_delta', label: 'SpO2 drop from baseline (-4%)', contribution: 0.48 },
      { feature: 'mq135_lag72', label: 'Elevated VOC exposure (72h lag)', contribution: 0.27 },
      { feature: 'hr_trend', label: 'Heart rate rise (+16 bpm)', contribution: 0.18 },
      { feature: 'humidity', label: 'Ambient humidity (48%)', contribution: -0.05 },
    ],
    timeline: [
      { step: 'Detected', timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(), detail: 'On-device RF + safety rule' },
      { step: 'Device alerted', timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(), detail: 'Tier 1 haptic & buzzer' },
      { step: 'Synced', timestamp: new Date(Date.now() - 11 * 60 * 1000).toISOString(), detail: 'Uploaded to Supabase' },
      { step: 'Notified', timestamp: new Date(Date.now() - 11 * 60 * 1000).toISOString(), detail: 'Tier 2 Web Push to Henry James' },
    ],
  },
  {
    id: 'alt-100',
    type: 'High Heart Rate',
    reason: 'Heart rate reached 122 bpm at rest',
    spo2: 95,
    heartRate: 122,
    onsetTime: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    status: 'Acknowledged',
    acknowledgedBy: 'Helen (Patient)',
    acknowledgedAt: new Date(Date.now() - 3.9 * 60 * 60 * 1000).toISOString(),
    tierReached: 2,
    explanations: [
      { feature: 'hr_peak', label: 'Resting HR spike (122 bpm)', contribution: 0.55 },
      { feature: 'spo2_delta', label: 'Mild SpO2 dip (95%)', contribution: 0.14 },
    ],
    timeline: [
      { step: 'Detected', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() },
      { step: 'Device alerted', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() },
      { step: 'Synced', timestamp: new Date(Date.now() - 3.98 * 60 * 60 * 1000).toISOString() },
      { step: 'Acknowledged', timestamp: new Date(Date.now() - 3.9 * 60 * 60 * 1000).toISOString(), detail: 'Helen (Patient)' },
    ],
  },
];

export const MOCK_MESSAGES: MessageItem[] = [
  {
    id: 'm-1',
    sender: 'BREATH',
    senderName: 'BREATH System',
    text: 'Alert: Low SpO2 (92%) detected. Please check your device.',
    timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    deliveryState: 'Delivered',
  },
  {
    id: 'm-2',
    sender: 'Patient',
    senderName: 'Helen',
    text: "I'm okay now. Thanks.",
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    deliveryState: 'Delivered',
  },
  {
    id: 'm-3',
    sender: 'Caregiver',
    senderName: 'Henry James',
    text: 'Great! Stay safe and keep your inhaler nearby.',
    timestamp: new Date(Date.now() - 9 * 60 * 1000).toISOString(),
    deliveryState: 'Delivered',
  },
];

export type TimeRangeKey = '30m' | '1h' | '6h' | '24h' | '7d';

export function generateTimeWindowSeries(range: TimeRangeKey, withGap = true): VitalReading[] {
  const now = Date.now();
  const config: Record<TimeRangeKey, { points: number; stepMs: number }> = {
    '30m': { points: 16, stepMs: 2 * 60 * 1000 },
    '1h': { points: 16, stepMs: 4 * 60 * 1000 },
    '6h': { points: 19, stepMs: 20 * 60 * 1000 },
    '24h': { points: 25, stepMs: 60 * 60 * 1000 },
    '7d': { points: 29, stepMs: 6 * 60 * 60 * 1000 },
  };
  const { points, stepMs } = config[range];
  const list: VitalReading[] = [];
  for (let i = points - 1; i >= 0; i--) {
    const ts = new Date(now - i * stepMs).toISOString();
    if (withGap && (i === Math.floor(points / 2) || i === Math.floor(points / 2) - 1)) {
      list.push({
        timestamp: ts,
        spo2: null,
        heartRate: null,
        respRate: null,
        signalQuality: 'no_contact',
      });
      continue;
    }
    const spo2 = Math.min(100, Math.max(88, Math.round(96 + Math.sin(i * 0.45) * 2.2)));
    const hr = Math.round(74 + Math.cos(i * 0.35) * 9);
    const rr = Math.round(16 + Math.sin(i * 0.25) * 2);
    list.push({
      timestamp: ts,
      spo2,
      heartRate: hr,
      respRate: rr,
      signalQuality: 'good',
    });
  }
  return list;
}

export function generateTrendSeries(points = 24, withGap = true): VitalReading[] {
  const now = Date.now();
  const list: VitalReading[] = [];
  for (let i = points - 1; i >= 0; i--) {
    const ts = new Date(now - i * 5 * 60 * 1000).toISOString();
    if (withGap && (i === 9 || i === 10)) {
      list.push({
        timestamp: ts,
        spo2: null,
        heartRate: null,
        respRate: null,
        signalQuality: 'no_contact',
      });
      continue;
    }
    const spo2 = Math.round(95 + Math.sin(i * 0.4) * 2);
    const hr = Math.round(74 + Math.cos(i * 0.35) * 8);
    const rr = Math.round(16 + Math.sin(i * 0.2) * 2);
    list.push({
      timestamp: ts,
      spo2,
      heartRate: hr,
      respRate: rr,
      signalQuality: 'good',
    });
  }
  return list;
}

export const EVALUATION_METRICS = {
  personalizedVsStatic: [
    { metric: 'Sensitivity (%)', personalized: 91.4, staticModel: 74.2 },
    { metric: 'Specificity (%)', personalized: 94.8, staticModel: 86.1 },
    { metric: 'PR-AUC', personalized: 0.89, staticModel: 0.72 },
    { metric: 'False Alarms / Day', personalized: 0.3, staticModel: 1.8 },
  ],
  esp32Benchmarks: {
    inferenceLatencyMs: 3.8,
    flashFootprintKB: 184,
    ramUsageKB: 42,
    batteryLifeHours: 26.5,
  },
};
