import { NavLink } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookHeart,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Home,
  PhoneCall,
  Settings,
  UserCheck,
  Watch,
  Wind,
} from 'lucide-react';
import { useBreathStore } from '../store/useBreathStore';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const { role, patientName, userEmail, device } = useBreathStore();

  const patientGroups = [
    {
      label: 'Monitoring',
      items: [
        { to: '/patient/home', label: 'Home', icon: Home },
        { to: '/patient/trends', label: 'Vital Trends', icon: Activity },
        { to: '/patient/reports', label: 'Health Reports', icon: FileText },
        { to: '/patient/journal', label: 'Respiratory Journal', icon: BookHeart },
        { to: '/patient/risk-engine', label: 'Risk Engine', icon: Cpu },
        { to: '/patient/environment', label: 'Environment', icon: Wind },
        { to: '/patient/alerts', label: 'Alerts & Messages', icon: Bell },
      ],
    },
    {
      label: 'Safety & Device',
      items: [
        { to: '/patient/contacts', label: 'Emergency Contacts', icon: PhoneCall },
        { to: '/patient/device', label: 'Connected Watch', icon: Watch },
      ],
    },
  ];

  const caregiverGroups = [
    {
      label: 'Caregiving',
      items: [
        { to: '/caregiver/home', label: 'Patient Overview', icon: Home },
        { to: '/caregiver/trends', label: 'Vital Trends', icon: Activity },
        { to: '/caregiver/alerts', label: 'Alerts & Messages', icon: Bell },
      ],
    },
    {
      label: 'Access',
      items: [{ to: '/caregiver/settings', label: 'Caregiver Settings', icon: UserCheck }],
    },
  ];

  const groups = role === 'caregiver' ? caregiverGroups : patientGroups;

  return (
    <aside
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-color)',
      }}
      className={`hidden md:flex flex-col border-r shrink-0 transition-all duration-200 ${
        collapsed ? 'w-[76px] p-3' : 'w-64 p-4'
      }`}
    >
      {/* Brand + Collapse */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <BrandLogo
          size={collapsed ? 40 : 52}
          showName={!collapsed}
          subtitle="Asthma Monitor"
        />
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{ color: 'var(--text-secondary)' }}
          className="rounded-lg p-1.5 hover:opacity-80"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="mt-5 flex-1 space-y-6 overflow-y-auto" aria-label="Primary navigation">
        {groups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div
                className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    style={({ isActive }) => ({
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                      color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    })}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px]"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Compact Connected Device Summary */}
      {!collapsed && (
        <NavLink
          to={role === 'caregiver' ? '/caregiver/home' : '/patient/device'}
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
          className="mt-4 rounded-xl border p-3 text-xs block hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center justify-between font-semibold" style={{ color: 'var(--text-primary)' }}>
            <span>{device.name}</span>
            <span style={{ color: device.connected ? 'var(--status-ok)' : 'var(--status-offline)' }}>
              {device.battery}%
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between" style={{ color: 'var(--text-secondary)' }}>
            <span>{device.connected ? 'Connected' : 'Disconnected'}</span>
            <span>Signal: {device.signal}</span>
          </div>
        </NavLink>
      )}

      {/* Profile & Settings at Bottom */}
      <div className="mt-3 pt-3 border-t space-y-1" style={{ borderColor: 'var(--border-color)' }}>
        <NavLink
          to={role === 'caregiver' ? '/caregiver/settings' : '/patient/settings'}
          style={({ isActive }) => ({
            backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
            color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
          })}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium min-h-[44px]"
        >
          <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Settings</span>}
        </NavLink>

        {!collapsed && (
          <div className="px-3 py-2 flex items-center gap-2.5">
            <div
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
            >
              {role === 'caregiver' ? 'HJ' : patientName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {role === 'caregiver' ? 'Henry James' : patientName}
              </div>
              <div className="truncate text-[11px] capitalize" style={{ color: 'var(--text-secondary)' }}>
                {role} • {userEmail}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
