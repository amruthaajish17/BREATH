const API_BASE = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8080/api/v1';

export interface BackendProfile {
  id: string;
  full_name: string;
  email: string;
  role: 'patient' | 'caregiver' | 'admin';
}

export interface BackendDevice {
  id: string;
  device_name: string;
  device_identifier: string;
  is_active: boolean;
}

export interface BackendSensorReadingList {
  items: BackendSensorReading[];
  total: number;
  limit: number;
  offset: number;
}

export interface BackendSensorReading {
  id: string;
  device_id: string;
  patient_id: string;
  heart_rate: number | null;
  spo2: number | null;
  body_temperature: number | null;
  room_temperature: number | null;
  humidity: number | null;
  air_quality: number | null;
  recorded_at: string;
  received_at: string;
}

export interface BackendAlert {
  id: string;
  metric: string;
  observed_value: number;
  threshold_value: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'acknowledged' | 'resolved';
  message: string;
  acknowledged_at: string | null;
  triggered_at: string;
}

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export const breathApi = {
  getProfile: (token: string) => apiFetch<BackendProfile>('/profiles/me', token),
  getDevices: (token: string) => apiFetch<BackendDevice[]>('/sensors/devices', token),
  getLatestReading: (token: string) => apiFetch<BackendSensorReading>('/sensors/latest', token),
  getReadings: (token: string, startDate?: string, limit = 200) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (startDate) params.set('start_date', startDate);
    return apiFetch<BackendSensorReadingList>(`/sensors/readings?${params.toString()}`, token);
  },
  getAlerts: (token: string) => apiFetch<{ items: BackendAlert[]; total: number }>('/alerts?limit=20', token),
  acknowledgeAlert: (token: string, alertId: string) =>
    apiFetch<BackendAlert>(`/alerts/${alertId}/acknowledge`, token, { method: 'POST', body: '{}' }),
};