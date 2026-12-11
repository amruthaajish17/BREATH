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

interface BreathState {
  isAuthenticated: boolean;
  userEmail: string;
  patientName: string;
  role: UserRole;

  // Appearance & Accessibility
  appearance: AppearanceMode;
  accentTheme: AccentTheme;
  textSize: TextSize;
  highContrast: boolean;

  // Monitoring & Device State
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

  // Collections
  alerts: AlertIncident[];
  contacts: EmergencyContact[];
  linkedCaregivers: LinkedCaregiver[];
  linkedPatients: LinkedPatient[];
  selectedPatientId: string;
  messages: MessageItem[];
  pendingQueueCount: number;
  toastMessage: string | null;

  // Actions
  signIn: (email: string, role?: UserRole) => void;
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

function applyThemeToDom(appearance: AppearanceMode, accent: AccentTheme, textSize: TextSize, highContrast: boolean) {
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
    // Ignore storage errors in restricted environments
  }
}

function loadThemePrefs(): {
  appearance: AppearanceMode;
  accentTheme: AccentTheme;
  textSize: TextSize;
  highContrast: boolean;
} {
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

export const useBreathStore = create<BreathState>((set, get) => ({
  isAuthenticated: previewRole === 'patient' || previewRole === 'caregiver',
  userEmail: previewEmail ?? '',
  patientName: 'Helen',
  role: previewRole === 'caregiver' ? 'caregiver' : 'patient',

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
  device: {
    ...MOCK_DEVICE,
    pendingRecords: 0,
    wifiSsid: "Helen's Home",
  },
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
      userEmail: email,
      role,
      toastMessage: `Signed in as ${email}`,
    });
  },

  signOut: async () => {
    await purgeAllOfflineData();
    window.sessionStorage.removeItem('breath-preview-role');
    window.sessionStorage.removeItem('breath-preview-email');
    set({
      isAuthenticated: false,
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
          queued.length > 0 ? `Replayed ${queued.length} queued offline action(s).` : 'Connection restored.',
      }));
    } else {
      set({ toastMessage: 'Offline mode enabled. Tier 1 local alerts remain active.' });
    }
  },

  setSimulatedScenario: (scenario) => {
    const now = new Date().toISOString();
    if (scenario === 'OK') {
      set({
        riskState: 'OK',
        signalQuality: 'good',
        isStale: false,
        currentSpo2: 96,
        currentHr: 72,
        currentRespRate: 16,
        lastUpdated: now,
      });
    } else if (scenario === 'Elevated Risk') {
      set({
        riskState: 'Elevated Risk',
        signalQuality: 'good',
        isStale: false,
        currentSpo2: 92,
        currentHr: 88,
        currentRespRate: 20,
        lastUpdated: now,
      });
    } else if (scenario === 'ALERT') {
      set({
        riskState: 'ALERT',
        signalQuality: 'good',
        isStale: false,
        currentSpo2: 88,
        currentHr: 122,
        currentRespRate: 24,
        lastUpdated: now,
      });
    } else if (scenario === 'No Contact') {
      set({
        riskState: 'OK',
        signalQuality: 'no_contact',
        isStale: false,
        currentSpo2: null,
        currentHr: null,
        currentRespRate: null,
        lastUpdated: now,
      });
    } else if (scenario === 'Stale') {
      set({
        isStale: true,
        lastUpdated: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      });
    }
  },

  acknowledgeAlert: async (alertId, actor = 'Helen (Patient)') => {
    const { isOffline, userEmail } = get();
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
    const newContact: EmergencyContact = {
      ...contact,
      id: `c-${Date.now()}`,
    };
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
      toastMessage: 'BREATH Watch S3 unpaired.',
    })),

  syncNow: async () => {
    set({ isSyncing: true });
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
