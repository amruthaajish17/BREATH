import { create } from 'zustand';
import type {
  AccentTheme,
  AlertIncident,
  AppearanceMode,
  DeviceStatus,
  EmergencyContact,
  EnvironmentReading,
  LinkedCaregiver,
  LinkedPatient,
  MessageItem,
  RiskState,
  SignalQuality,
  TextSize,
  UserRole,
} from '../types/breath';
import {
  MOCK_ALERTS,
  MOCK_CONTACTS,
  MOCK_DEVICE,
  MOCK_ENVIRONMENT,
  MOCK_MESSAGES,
} from '../mocks/data';
import {
  enqueueOfflineAction,
  getQueuedOfflineActions,
  purgeAllOfflineData,
  removeOfflineAction,
} from '../offline/queue';
import { supabase } from '../lib/supabase';
import { breathApi, type BackendAlert, type BackendSensorReading } from '../lib/api';

let livePollTimer: number | null = null;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;

function applySensorReading(state: BreathState, r: BackendSensorReading): Partial<BreathState> {
  const spo2 = r.spo2 !== null ? Math.round(r.spo2) : null;
  const hr = r.heart_rate !== null ? Math.round(r.heart_rate) : null;
  const hasFinger = spo2 !== null || hr !== null;

  let risk: RiskState = 'OK';
  if ((spo2 !== null && spo2 < 91) || (hr !== null && hr > 120)) risk = 'ALERT';
  else if ((spo2 !== null && spo2 <= 94) || (hr !== null && hr >= 100)) risk = 'Elevated Risk';

  return {
    currentSpo2: spo2,
    currentHr: hr,
    signalQuality: hasFinger ? 'good' : 'no_contact',
    riskState: risk,
    lastUpdated: r.recorded_at,
    isStale: Date.now() - new Date(r.recorded_at).getTime() > 5 * 60 * 1000,
    environment: {
      aqiRelative: r.air_quality !== null ? Math.round(r.air_quality) : state.environment.aqiRelative,
      temperatureC: r.room_temperature !== null ? Number(r.room_temperature.toFixed(1)) : state.environment.temperatureC,
      humidityPercent: r.humidity !== null ? Math.round(r.humidity) : state.environment.humidityPercent,
      source: 'BREATH ESP32 (BME680)',
      timestamp: r.recorded_at,
    },
    device: {
      ...state.device,
      connected: true,
      wifiConnected: true,
      lastSync: r.received_at ?? r.recorded_at,
      pendingRecords: 0,
    },
  };
}

function mapBackendAlert(a: BackendAlert): AlertIncident {
  const type =
    a.metric === 'spo2'
      ? 'Low SpO2'
      : a.metric === 'heart_rate'
        ? 'High Heart Rate'
        : 'Elevated Risk';

  return {
    id: a.id,
    type,
    reason: a.message,
    spo2: a.metric === 'spo2' ? a.observed_value : null,
    heartRate: a.metric === 'heart_rate' ? a.observed_value : null,
    onsetTime: a.triggered_at,
    status: a.status === 'acknowledged' || a.status === 'resolved' ? 'Acknowledged' : 'New',
    acknowledgedAt: a.acknowledged_at ?? undefined,
    tierReached: a.severity === 'critical' || a.severity === 'high' ? 3 : 2,
    explanations: [],
    timeline: [
      { step: 'Detected', timestamp: a.triggered_at, detail: a.message },
      ...(a.acknowledged_at
        ? [{ step: 'Acknowledged' as const, timestamp: a.acknowledged_at }]
        : []),
    ],
  };
}

interface BreathState {
  isAuthenticated: boolean;
  isLiveMode: boolean;
  accessToken: string | null;
  userEmail: string;
  patientName: string;
  role: UserRole;

  appearance: AppearanceMode;
  accentTheme: AccentTheme;
  textSize: TextSize;
  highContrast: boolean;

  isOffline: boolean;
  isStale: boolean;
  isSyncing: boolean;
  riskState: RiskState;
  signalQuality: SignalQuality;
  currentSpo2: number | null;
  currentHr: number | null;
  currentRespRate: number | null;
  lastUpdated: string;
  device: DeviceStatus;
  environment: EnvironmentReading;

  alerts: AlertIncident[];
  contacts: EmergencyContact[];
  linkedCaregivers: LinkedCaregiver[];
  linkedPatients: LinkedPatient[];
  selectedPatientId: string;
  messages: MessageItem[];
  pendingQueueCount: number;
  toastMessage: string | null;

  signIn: (email: string, role?: UserRole) => void;
  signInWithBackend: (email: string, password: string) => Promise<{ role: UserRole }>;
  fetchLiveData: () => Promise<void>;
  signOut: () => Promise<void>;
  setRole: (role: UserRole) => void;
  setAppearance: (mode: AppearanceMode) => void;
  setAccentTheme: (theme: AccentTheme) => void;
  setTextSize: (size: TextSize) => void;
  setHighContrast: (enabled: boolean) => void;
  setSelectedPatientId: (id: string) => void;
  toggleOffline: () => Promise<void>;
  setSimulatedScenario: (scenario: 'OK' | 'Elevated Risk' | 'ALERT' | 'No Contact' | 'Stale') => void;
  acknowledgeAlert: (alertId: string, actor?: string) => Promise<void>;
  markFalseAlarm: (alertId: string) => Promise<void>;
  sendMessage: (text: string, sender?: 'Patient' | 'Caregiver') => Promise<void>;
  addContact: (contact: Omit<EmergencyContact, 'id'>) => Promise<void>;
  editContact: (id: string, updates: Partial<Omit<EmergencyContact, 'id'>>) => void;
  deleteContact: (id: string) => void;
  revokeCaregiver: (id: string) => void;
  unpairDevice: () => void;
  syncNow: () => Promise<void>;
  clearToast: () => void;
}

function applyThemeToDom(
  appearance: AppearanceMode,
  accent: AccentTheme,
  textSize: TextSize,
  highContrast: boolean
) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  const isDark = appearance === 'dark' || (appearance === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.setAttribute('data-accent', accent);
  document.documentElement.setAttribute('data-text-size', textSize);
  document.documentElement.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
  try {
    window.localStorage.setItem(
      'breath-theme-prefs',
      JSON.stringify({ appearance, accentTheme: accent, textSize, highContrast })
    );
  } catch {
    // Ignore storage errors
  }
}

function loadThemePrefs() {
  const defaults = {
    appearance: 'dark' as AppearanceMode,
    accentTheme: 'ocean' as AccentTheme,
    textSize: 'normal' as TextSize,
    highContrast: false,
  };
  try {
    const raw = window.localStorage.getItem('breath-theme-prefs');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      appearance: parsed.appearance ?? defaults.appearance,
      accentTheme: parsed.accentTheme ?? defaults.accentTheme,
      textSize: parsed.textSize ?? defaults.textSize,
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return defaults;
  }
}

const initialThemePrefs = loadThemePrefs();
applyThemeToDom(
  initialThemePrefs.appearance,
  initialThemePrefs.accentTheme,
  initialThemePrefs.textSize,
  initialThemePrefs.highContrast
);

const previewRole = window.sessionStorage.getItem('breath-preview-role');
const previewEmail = window.sessionStorage.getItem('breath-preview-email');

interface LiveSessionMeta {
  email: string;
  patientName: string;
  role: UserRole;
}

function loadLiveSessionMeta(): LiveSessionMeta | null {
  try {
    const raw = window.localStorage.getItem('breath-live-session');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.email) return null;
    return {
      email: parsed.email,
      patientName: parsed.patientName ?? 'Patient',
      role: parsed.role === 'caregiver' ? 'caregiver' : 'patient',
    };
  } catch {
    return null;
  }
}

const savedLive = loadLiveSessionMeta();

export const useBreathStore = create<BreathState>((set, get) => ({
  isAuthenticated: Boolean(savedLive) || previewRole === 'patient' || previewRole === 'caregiver',
  isLiveMode: Boolean(savedLive),
  accessToken: null,
  userEmail: savedLive?.email ?? previewEmail ?? '',
  patientName: savedLive?.patientName ?? 'Helen',
  role: savedLive?.role ?? (previewRole === 'caregiver' ? 'caregiver' : 'patient'),

  appearance: initialThemePrefs.appearance,
  accentTheme: initialThemePrefs.accentTheme,
  textSize: initialThemePrefs.textSize,
  highContrast: initialThemePrefs.highContrast,

  isOffline: false,
  isStale: false,
  isSyncing: false,
  riskState: 'OK',
  signalQuality: 'good',
  currentSpo2: 96,
  currentHr: 72,
  currentRespRate: 16,
  lastUpdated: new Date().toISOString(),
  device: { ...MOCK_DEVICE, pendingRecords: 0, wifiSsid: "Helen's Home" },
  environment: MOCK_ENVIRONMENT,
  alerts: MOCK_ALERTS,
  contacts: MOCK_CONTACTS,
  linkedCaregivers: [
    {
      id: 'cg-1',
      name: 'Henry James',
      relationship: 'Parent',
      email: 'henry.james@example.com',
      status: 'Accepted',
      consentedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'cg-2',
      name: 'Dr. Meera Nair',
      relationship: 'Pulmonologist',
      email: 'meera.nair@clinic.example',
      status: 'Pending',
    },
  ],
  linkedPatients: [
    {
      id: 'p-1',
      name: 'Helen',
      age: 14,
      riskState: 'OK',
      spo2: 96,
      heartRate: 72,
      lastUpdated: new Date().toISOString(),
      deviceConnected: true,
      battery: 82,
    },
    {
      id: 'p-2',
      name: 'Arjun',
      age: 9,
      riskState: 'Elevated Risk',
      spo2: 93,
      heartRate: 94,
      lastUpdated: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
      deviceConnected: true,
      battery: 64,
    },
  ],
  selectedPatientId: 'p-1',
  messages: MOCK_MESSAGES,
  pendingQueueCount: 0,
  toastMessage: null,

  signIn: (email, role = 'patient') => {
    window.sessionStorage.setItem('breath-preview-role', role);
    window.sessionStorage.setItem('breath-preview-email', email);
    set({
      isAuthenticated: true,
      isLiveMode: false,
      accessToken: null,
      userEmail: email,
      role,
      toastMessage: `Signed in to preview as ${email}`,
    });
  },

  signInWithBackend: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      throw new Error(error?.message || 'Invalid email or password.');
    }
    const token = data.session.access_token;
    const profile = await breathApi.getProfile(token);
    const mappedRole: UserRole = profile.role === 'caregiver' ? 'caregiver' : 'patient';

    try {
      window.localStorage.setItem(
        'breath-live-session',
        JSON.stringify({ email: profile.email, patientName: profile.full_name, role: mappedRole })
      );
    } catch {
      // Ignore storage errors
    }

    set({
      isAuthenticated: true,
      isLiveMode: true,
      accessToken: token,
      userEmail: profile.email,
      patientName: profile.full_name,
      role: mappedRole,
      toastMessage: `Connected live as ${profile.full_name}`,
    });

    await get().fetchLiveData();
    startLiveSync();

    return { role: mappedRole };
  },

  fetchLiveData: async () => {
    const { accessToken, isLiveMode } = get();
    if (!isLiveMode || !accessToken) return;

    try {
      const [latestRes, devicesRes, alertsRes] = await Promise.allSettled([
        breathApi.getLatestReading(accessToken),
        breathApi.getDevices(accessToken),
        breathApi.getAlerts(accessToken),
      ]);

      set((state) => {
        const next: Partial<BreathState> = {};

        if (latestRes.status === 'fulfilled') {
          Object.assign(next, applySensorReading(state, latestRes.value));
        }

        if (devicesRes.status === 'fulfilled' && devicesRes.value.length > 0) {
          const d = devicesRes.value[0];
          next.device = {
            ...(next.device ?? state.device),
            name: `${d.device_name} (${d.device_identifier})`,
            connected: d.is_active,
          };
        }

        if (alertsRes.status === 'fulfilled') {
          next.alerts = alertsRes.value.items.map(mapBackendAlert);
        }

        return next;
      });
    } catch {
      // Keep last known reading on transient poll hiccup
    }
  },

  signOut: async () => {
    if (livePollTimer !== null) {
      window.clearInterval(livePollTimer);
      livePollTimer = null;
    }
    if (realtimeChannel) {
      void supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    await supabase.auth.signOut().catch(() => {});
    await purgeAllOfflineData();
    window.localStorage.removeItem('breath-live-session');
    window.sessionStorage.removeItem('breath-preview-role');
    window.sessionStorage.removeItem('breath-preview-email');
    set({
      isAuthenticated: false,
      isLiveMode: false,
      accessToken: null,
      pendingQueueCount: 0,
      toastMessage: 'Signed out and cleared local health cache.',
    });
  },

  setRole: (role) => {
    window.sessionStorage.setItem('breath-preview-role', role);
    set({ role });
  },

  setAppearance: (appearance) => {
    const { accentTheme, textSize, highContrast } = get();
    applyThemeToDom(appearance, accentTheme, textSize, highContrast);
    set({ appearance });
  },

  setAccentTheme: (accentTheme) => {
    const { appearance, textSize, highContrast } = get();
    applyThemeToDom(appearance, accentTheme, textSize, highContrast);
    set({ accentTheme });
  },

  setTextSize: (textSize) => {
    const { appearance, accentTheme, highContrast } = get();
    applyThemeToDom(appearance, accentTheme, textSize, highContrast);
    set({ textSize });
  },

  setHighContrast: (highContrast) => {
    const { appearance, accentTheme, textSize } = get();
    applyThemeToDom(appearance, accentTheme, textSize, highContrast);
    set({ highContrast });
  },

  setSelectedPatientId: (selectedPatientId) => set({ selectedPatientId }),

  toggleOffline: async () => {
    const nextOffline = !get().isOffline;
    set({ isOffline: nextOffline });
    if (!nextOffline) {
      const queued = await getQueuedOfflineActions(get().userEmail);
      for (const action of queued) {
        await removeOfflineAction(action.id);
      }
      set((state) => ({
        pendingQueueCount: 0,
        alerts: state.alerts.map((a) => ({ ...a, pendingSync: false })),
        messages: state.messages.map((m) =>
          m.deliveryState === 'Pending sync' ? { ...m, deliveryState: 'Delivered' } : m
        ),
        toastMessage:
          queued.length > 0
            ? `Replayed ${queued.length} queued offline action(s).`
            : 'Connection restored.',
      }));
      if (get().isLiveMode) void get().fetchLiveData();
    } else {
      set({ toastMessage: 'Offline mode enabled. Tier 1 local alerts remain active.' });
    }
  },

  setSimulatedScenario: (scenario) => {
    const now = new Date().toISOString();
    if (scenario === 'OK') {
      set({ riskState: 'OK', signalQuality: 'good', isStale: false, currentSpo2: 96, currentHr: 72, currentRespRate: 16, lastUpdated: now });
    } else if (scenario === 'Elevated Risk') {
      set({ riskState: 'Elevated Risk', signalQuality: 'good', isStale: false, currentSpo2: 92, currentHr: 88, currentRespRate: 20, lastUpdated: now });
    } else if (scenario === 'ALERT') {
      set({ riskState: 'ALERT', signalQuality: 'good', isStale: false, currentSpo2: 88, currentHr: 122, currentRespRate: 24, lastUpdated: now });
    } else if (scenario === 'No Contact') {
      set({ riskState: 'OK', signalQuality: 'no_contact', isStale: false, currentSpo2: null, currentHr: null, currentRespRate: null, lastUpdated: now });
    } else if (scenario === 'Stale') {
      set({ isStale: true, lastUpdated: new Date(Date.now() - 45 * 60 * 1000).toISOString() });
    }
  },

  acknowledgeAlert: async (alertId, actor = 'Patient') => {
    const { isOffline, isLiveMode, accessToken, userEmail } = get();
    const now = new Date().toISOString();
    if (isOffline) {
      await enqueueOfflineAction({
        id: `act-${Date.now()}`,
        accountId: userEmail,
        type: 'ACKNOWLEDGE_ALERT',
        targetId: alertId,
        payload: { actor, timestamp: now },
        createdAt: now,
      });
    } else if (isLiveMode && accessToken) {
      await breathApi.acknowledgeAlert(accessToken, alertId).catch(() => {});
    }
    set((state) => ({
      pendingQueueCount: isOffline ? state.pendingQueueCount + 1 : state.pendingQueueCount,
      riskState: state.riskState === 'ALERT' ? 'Elevated Risk' : state.riskState,
      alerts: state.alerts.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: 'Acknowledged',
              acknowledgedBy: actor,
              acknowledgedAt: now,
              pendingSync: isOffline,
              timeline: [
                ...a.timeline,
                { step: 'Acknowledged', timestamp: now, detail: isOffline ? `${actor} (Pending sync)` : actor },
              ],
            }
          : a
      ),
      toastMessage: isOffline
        ? 'Acknowledged locally (Pending sync).'
        : 'Alert acknowledged. Recorded readings remain unchanged.',
    }));
  },

  markFalseAlarm: async (alertId) => {
    const { isOffline, userEmail, role } = get();
    if (role !== 'patient') {
      set({ toastMessage: 'Only the patient can mark an alert as a false alarm.' });
      return;
    }
    const now = new Date().toISOString();
    if (isOffline) {
      await enqueueOfflineAction({
        id: `act-${Date.now()}`,
        accountId: userEmail,
        type: 'MARK_FALSE_ALARM',
        targetId: alertId,
        payload: { timestamp: now },
        createdAt: now,
      });
    }
    set((state) => ({
      pendingQueueCount: isOffline ? state.pendingQueueCount + 1 : state.pendingQueueCount,
      riskState: 'OK',
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, status: 'False alarm', pendingSync: isOffline } : a
      ),
      toastMessage: isOffline
        ? 'False alarm queued (Pending sync).'
        : 'False alarm recorded for cloud recalibration.',
    }));
  },

  sendMessage: async (text, sender = 'Patient') => {
    const { isOffline, userEmail, patientName } = get();
    const now = new Date().toISOString();
    const msgId = `m-${Date.now()}`;
    if (isOffline) {
      await enqueueOfflineAction({
        id: `act-${Date.now()}`,
        accountId: userEmail,
        type: 'SEND_MESSAGE',
        targetId: msgId,
        payload: { text, sender },
        createdAt: now,
      });
    }
    set((state) => ({
      pendingQueueCount: isOffline ? state.pendingQueueCount + 1 : state.pendingQueueCount,
      messages: [
        ...state.messages,
        {
          id: msgId,
          sender,
          senderName: sender === 'Patient' ? patientName : 'Henry James',
          text,
          timestamp: now,
          deliveryState: isOffline ? 'Pending sync' : 'Delivered',
        },
      ],
    }));
  },

  addContact: async (contact) => {
    const newContact: EmergencyContact = { ...contact, id: `c-${Date.now()}` };
    set((state) => ({
      contacts: [...state.contacts, newContact],
      toastMessage: `Saved ${contact.name} to emergency contacts.`,
    }));
  },

  editContact: (id, updates) =>
    set((state) => ({
      contacts: state.contacts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      toastMessage: 'Emergency contact updated.',
    })),

  deleteContact: (id) =>
    set((state) => ({
      contacts: state.contacts.filter((c) => c.id !== id),
      toastMessage: 'Emergency contact removed.',
    })),

  revokeCaregiver: (id) =>
    set((state) => ({
      linkedCaregivers: state.linkedCaregivers.map((cg) =>
        cg.id === id ? { ...cg, status: 'Revoked' } : cg
      ),
      toastMessage: 'Caregiver access revoked.',
    })),

  unpairDevice: () =>
    set((state) => ({
      device: { ...state.device, connected: false },
      toastMessage: 'BREATH Watch unpaired.',
    })),

  syncNow: async () => {
    set({ isSyncing: true });
    if (get().isLiveMode) {
      await get().fetchLiveData();
      set({ isSyncing: false, toastMessage: 'Live sync complete.' });
      return;
    }
    await new Promise((r) => setTimeout(r, 450));
    const now = new Date().toISOString();
    set((state) => ({
      isSyncing: false,
      isStale: false,
      lastUpdated: now,
      device: { ...state.device, lastSync: now, pendingRecords: 0 },
      toastMessage: 'Sync complete. Latest readings updated.',
    }));
  },

  clearToast: () => set({ toastMessage: null }),
}));

function startLiveSync() {
  if (realtimeChannel) {
    void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  realtimeChannel = supabase
    .channel('breath-live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'sensor_readings' },
      (payload) => {
        const { isLiveMode, isOffline } = useBreathStore.getState();
        if (!isLiveMode || isOffline) return;
        const row = payload.new as BackendSensorReading;
        useBreathStore.setState((state) => applySensorReading(state, row));
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'alerts' },
      () => {
        const { isLiveMode, isOffline, fetchLiveData } = useBreathStore.getState();
        if (isLiveMode && !isOffline) {
          void fetchLiveData();
        }
      }
    )
    .subscribe();

  if (livePollTimer !== null) window.clearInterval(livePollTimer);
  livePollTimer = window.setInterval(() => {
    const { isLiveMode, isOffline, fetchLiveData } = useBreathStore.getState();
    if (isLiveMode && !isOffline) {
      void fetchLiveData();
    }
  }, 30000);
}

async function restoreLiveSession() {
  const { data } = await supabase.auth.getSession();
  const session = data.session;

  if (!session) {
    if (window.localStorage.getItem('breath-live-session')) {
      window.localStorage.removeItem('breath-live-session');
      useBreathStore.setState({
        isAuthenticated: false,
        isLiveMode: false,
        accessToken: null,
      });
    }
    return;
  }

  const token = session.access_token;
  useBreathStore.setState({
    isAuthenticated: true,
    isLiveMode: true,
    accessToken: token,
  });

  try {
    const profile = await breathApi.getProfile(token);
    const mappedRole: UserRole = profile.role === 'caregiver' ? 'caregiver' : 'patient';
    window.localStorage.setItem(
      'breath-live-session',
      JSON.stringify({ email: profile.email, patientName: profile.full_name, role: mappedRole })
    );
    useBreathStore.setState({
      userEmail: profile.email,
      patientName: profile.full_name,
      role: mappedRole,
    });
  } catch {
    // Keep cached profile metadata if Render is briefly waking up
  }

  await useBreathStore.getState().fetchLiveData();
  startLiveSync();
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.access_token && useBreathStore.getState().isLiveMode) {
    useBreathStore.setState({ accessToken: session.access_token });
  }
});

void restoreLiveSession();