export type RiskState = 'OK' | 'Elevated Risk' | 'ALERT';

export type SignalQuality = 'good' | 'poor' | 'no_contact' | 'measuring';

export type UserRole = 'patient' | 'caregiver' | 'reviewer';

export type AppearanceMode = 'light' | 'dark' | 'system';
export type AccentTheme = 'ocean' | 'forest' | 'sunset' | 'rose' | 'purple';
export type TextSize = 'normal' | 'large' | 'xlarge';

export interface VitalReading {
  timestamp: string;
  spo2: number | null;
  heartRate: number | null;
  respRate?: number | null;
  signalQuality: SignalQuality;
}

export interface ExplanationFactor {
  feature: string;
  label: string;
  contribution: number;
}

export type AlertStatus = 'New' | 'Acknowledged' | 'False alarm' | 'Unacknowledged';

export interface AlertTimelineEvent {
  step: 'Detected' | 'Device alerted' | 'Synced' | 'Notified' | 'Acknowledged';
  timestamp: string;
  detail?: string;
}

export interface AlertIncident {
  id: string;
  type: 'Low SpO2' | 'High Heart Rate' | 'Elevated Risk';
  reason: string;
  spo2: number | null;
  heartRate: number | null;
  onsetTime: string;
  status: AlertStatus;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  pendingSync?: boolean;
  tierReached: 1 | 2 | 3;
  explanations: ExplanationFactor[];
  timeline: AlertTimelineEvent[];
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  priority: 'Primary' | 'Secondary';
  channels: ('push' | 'email' | 'sms')[];
}

export interface LinkedCaregiver {
  id: string;
  name: string;
  relationship: string;
  email: string;
  status: 'Accepted' | 'Pending' | 'Revoked';
  consentedAt?: string;
}

export interface LinkedPatient {
  id: string;
  name: string;
  age: number;
  riskState: RiskState;
  spo2: number | null;
  heartRate: number | null;
  lastUpdated: string;
  deviceConnected: boolean;
  battery: number;
}

export interface MessageItem {
  id: string;
  sender: 'BREATH' | 'Patient' | 'Caregiver';
  senderName: string;
  text: string;
  timestamp: string;
  deliveryState: 'Sending' | 'Sent' | 'Delivered' | 'Failed' | 'Pending sync';
}

export interface DeviceStatus {
  name: string;
  connected: boolean;
  battery: number;
  signal: 'Good' | 'Fair' | 'Poor';
  firmwareVersion: string;
  modelVersion: string;
  personalizationState: string;
  lastSync: string;
  pendingRecords: number;
  bufferUsedPercent: number;
  bufferUsedKB: number;
  wifiConnected: boolean;
  wifiSsid: string;
}

export interface EnvironmentReading {
  aqiRelative: number;
  temperatureC: number;
  humidityPercent: number;
  source: string;
  timestamp: string;
}

export interface OfflineAction {
  id: string;
  accountId: string;
  type: 'ACKNOWLEDGE_ALERT' | 'MARK_FALSE_ALARM' | 'SEND_MESSAGE' | 'SAVE_CONTACT';
  targetId: string;
  payload: Record<string, unknown>;
  createdAt: string;
}
