import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useBreathStore } from './store/useBreathStore';
import { ThemeProvider } from './theme/ThemeProvider';
import { AppShell } from './shared/AppShell';
import { PatientHome } from './features/patient/PatientHome';
import { PatientTrends } from './features/patient/PatientTrends';
import { PatientEnvironment } from './features/patient/PatientEnvironment';
import { PatientAlerts } from './features/patient/PatientAlerts';
import { PatientSettings } from './features/patient/PatientSettingsV2';
import { HealthReportsPage } from './features/reports/HealthReportsPage';
import { RespiratoryJournal } from './features/patient/RespiratoryJournal';
import { RiskEnginePage } from './features/patient/RiskEnginePage';
import { MessagesPage } from './features/patient/MessagesPage';
import { PatientContacts } from './features/patient/PatientContacts';
import { PatientDevice } from './features/patient/PatientDevice';
import { CaregiverHome } from './features/caregiver/CaregiverHome';
import { EvaluationView } from './features/evaluation/EvaluationView';
import { WatchSimulator } from './features/watch/WatchSimulator';
import { InvitationScreen, OfflineAuthScreen, PasswordResetScreen, SignInScreen, SignUpScreen } from './features/auth/AuthExperience';

const queryClient = new QueryClient();


export function App() {
  const { isAuthenticated, role } = useBreathStore();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={isAuthenticated ? <Navigate to={role === 'caregiver' ? '/caregiver/home' : '/patient/home'} replace /> : <SignInScreen />} />
          <Route path="/sign-up" element={<SignUpScreen />} />
          <Route path="/forgot-password" element={<PasswordResetScreen />} />
          <Route path="/offline" element={<OfflineAuthScreen />} />
          <Route path="/invitation/:token" element={<InvitationScreen />} />
          <Route element={isAuthenticated ? <AppShell /> : <Navigate to="/sign-in" replace />}>
            <Route path="/" element={<Navigate to={role === 'caregiver' ? '/caregiver/home' : '/patient/home'} replace />} />
            <Route path="/patient/home" element={role === 'patient' ? <PatientHome /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/trends" element={role === 'patient' ? <PatientTrends /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/reports" element={role === 'patient' ? <HealthReportsPage /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/journal" element={role === 'patient' ? <RespiratoryJournal /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/risk-engine" element={role === 'patient' ? <RiskEnginePage /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/environment" element={role === 'patient' ? <PatientEnvironment /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/alerts" element={role === 'patient' ? <PatientAlerts /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/messages" element={role === 'patient' ? <MessagesPage /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/contacts" element={role === 'patient' ? <PatientContacts /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/device" element={role === 'patient' ? <PatientDevice /> : <Navigate to="/caregiver/home" replace />} />
            <Route path="/patient/settings" element={role === 'patient' ? <PatientSettings /> : <Navigate to="/caregiver/settings" replace />} />

            <Route path="/caregiver/home" element={role === 'caregiver' ? <CaregiverHome /> : <Navigate to="/patient/home" replace />} />
            <Route path="/caregiver/trends" element={role === 'caregiver' ? <PatientTrends /> : <Navigate to="/patient/home" replace />} />
            <Route path="/caregiver/alerts" element={role === 'caregiver' ? <PatientAlerts /> : <Navigate to="/patient/home" replace />} />
            <Route path="/caregiver/messages" element={role === 'caregiver' ? <MessagesPage /> : <Navigate to="/patient/home" replace />} />
            <Route path="/caregiver/settings" element={role === 'caregiver' ? <PatientSettings /> : <Navigate to="/patient/settings" replace />} />

            <Route path="/dev/evaluation" element={<EvaluationView />} />
            <Route path="/dev/watch-simulator" element={<WatchSimulator />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
