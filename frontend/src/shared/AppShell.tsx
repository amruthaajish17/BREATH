import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Bell, CheckCircle2, Home, MessageSquare, Settings, X } from 'lucide-react';
import { useBreathStore } from '../store/useBreathStore';
import { Sidebar } from './Sidebar';
import { OfflineBanner } from './OfflineBanner';
import { DeveloperPanel } from './DeveloperPanel';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const { role, isOffline, pendingQueueCount, toastMessage, clearToast, alerts, messages } = useBreathStore();
  const activeAlertCount = alerts.filter((a) => a.status === 'New').length;
  const unreadMessageCount = messages.filter((m) => m.sender !== (role === 'caregiver' ? 'Caregiver' : 'Patient')).length > 0 ? 1 : 0;

  const mobileLinks =
    role === 'caregiver'
      ? [
          { to: '/caregiver/home', label: 'Overview', icon: Home },
          { to: '/caregiver/trends', label: 'Trends', icon: Activity },
          { to: '/caregiver/alerts', label: 'Alerts', icon: Bell, alertCount: activeAlertCount },
          { to: '/caregiver/messages', label: 'Messages', icon: MessageSquare, msgCount: unreadMessageCount },
          { to: '/caregiver/settings', label: 'Settings', icon: Settings },
        ]
      : [
          { to: '/patient/home', label: 'Home', icon: Home },
          { to: '/patient/trends', label: 'Trends', icon: Activity },
          { to: '/patient/alerts', label: 'Alerts', icon: Bell, alertCount: activeAlertCount },
          { to: '/patient/messages', label: 'Messages', icon: MessageSquare, msgCount: unreadMessageCount },
          { to: '/patient/settings', label: 'Settings', icon: Settings },
        ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />

      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {isOffline && <OfflineBanner pendingCount={pendingQueueCount} />}

        {/* Compact Theme-Aware Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-lg max-w-sm"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--status-ok)' }} />
            <span className="flex-1">{toastMessage}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification"
              style={{ color: 'var(--text-muted)' }}
              className="rounded p-1 hover:opacity-80"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 pb-24 md:pb-7 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t flex justify-around py-1.5"
        aria-label="Mobile navigation"
      >
        {mobileLinks.map((item) => {
          const Icon = item.icon;
          const alertCount = 'alertCount' in item ? item.alertCount ?? 0 : 0;
          const msgCount = 'msgCount' in item ? item.msgCount ?? 0 : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
              })}
              className="relative flex flex-col items-center justify-center px-2 py-1 text-[11px] font-medium min-w-[48px] min-h-[48px]"
            >
              <div className="relative">
                <Icon className="h-5 w-5 mb-0.5" aria-hidden="true" />
                {alertCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)]"
                    style={{ backgroundColor: 'var(--status-alert)' }}
                    aria-label={`${alertCount} active alerts`}
                  />
                )}
                {msgCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    {msgCount}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <DeveloperPanel />
    </div>
  );
}
