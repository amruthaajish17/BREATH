import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  Bell,
  ChevronRight,
  HeartPulse,
  HelpCircle,
  Laptop,
  Lock,
  LogOut,
  Palette,
  Shield,
  Smartphone,
  Trash2,
  User,
  UserPlus,
  Users,
  Watch,
  Wifi,
} from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import type { TextSize } from '../../types/breath';
import { ConfirmationDialog } from '../../shared/ConfirmationDialog';
import { BrandLogo } from '../../shared/BrandLogo';
import { ThemeGallery } from '../../theme/ThemeGallery';
import { EditProfileForm } from './settings/EditProfileForm';
import { DataSharingCard } from './settings/DataSharingCard';
import { ConsentCard } from './settings/ConsentCard';
import { ConsentHistory } from './settings/ConsentHistory';
import { StorageManagementCard } from './settings/StorageManagementCard';
import { DevicePairingWizard } from './settings/DevicePairingWizard';
import { DeviceDiagnostics } from './settings/DeviceDiagnostics';
import { TroubleshootingGuide } from './settings/TroubleshootingGuide';

type Tab = 'account' | 'safety' | 'network' | 'devices' | 'notifications' | 'appearance' | 'accessibility' | 'privacy' | 'support';

function Card({ title, icon: Icon, children, action }: { title: string; icon: typeof User; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
      <div className="mb-4 flex items-start justify-between gap-3"><div className="flex items-center gap-2"><Icon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} /><h3 className="text-sm font-bold">{title}</h3></div>{action}</div>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={onChange} className="relative h-7 w-12 shrink-0 rounded-full p-1" style={{ backgroundColor: checked ? 'var(--accent-primary)' : 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}><span className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} /></button>;
}

export function PatientSettings() {
  const store = useBreathStore();
  const { role, patientName, userEmail, textSize, highContrast, device, linkedCaregivers, linkedPatients } = store;
  const [tab, setTab] = useState<Tab>(role === 'caregiver' ? 'account' : 'account');
  const [confirm, setConfirm] = useState<{ title: string; description: string; label: string; action: () => void } | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [consentPush, setConsentPush] = useState(false);
  const [consentEmail, setConsentEmail] = useState(true);
  const [motionReduced, setMotionReduced] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [deviceView, setDeviceView] = useState<null | 'pair' | 'rename' | 'diagnostics'>(null);
  const [deviceNameInput, setDeviceNameInput] = useState(device.name);
  const [deviceRenameNotice, setDeviceRenameNotice] = useState<string | null>(null);
  const [mobileSubpageOpen, setMobileSubpageOpen] = useState(false);

  const navItems: { id: Tab; label: string; icon: typeof User }[] = role === 'patient'
    ? [
      { id: 'account', label: 'Account & Profile', icon: User },
      { id: 'safety', label: 'Health & Safety', icon: HeartPulse },
      { id: 'network', label: 'Caregiver Network', icon: Users },
      { id: 'devices', label: 'Connected Devices', icon: Watch },
      { id: 'notifications', label: 'Notifications', icon: Bell },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
      { id: 'privacy', label: 'Privacy & Data', icon: Lock },
      { id: 'support', label: 'Support & About', icon: HelpCircle },
    ]
    : [
      { id: 'account', label: 'Account & Profile', icon: User },
      { id: 'network', label: 'Linked Patients', icon: Users },
      { id: 'notifications', label: 'Notification Preferences', icon: Bell },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
      { id: 'privacy', label: 'Privacy & Data', icon: Lock },
      { id: 'support', label: 'Support & About', icon: HelpCircle },
    ];

  return (
    <div className="space-y-5">
      <header><h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1><p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>{role === 'patient' ? 'Account, monitoring, devices and personalisation.' : 'Caregiver account, patients and privacy.'}</p></header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Desktop/Tablet Sidebar Navigation (unchanged) */}
        <nav aria-label="Settings categories" className="hidden lg:flex lg:flex-col h-fit rounded-xl border p-2 lg:sticky lg:top-5 gap-1" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
          {navItems.map((item) => { const Icon = item.icon; const active = tab === item.id; return <button key={item.id} type="button" onClick={() => setTab(item.id)} className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold lg:w-full" style={{ backgroundColor: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--accent-primary)' : 'var(--text-secondary)' }}><Icon className="h-4 w-4 shrink-0" /><span className="whitespace-normal text-left">{item.label}</span></button>; })}
        </nav>

        {/* Mobile Native Settings Landing Page */}
        {!mobileSubpageOpen && (
          <div className="lg:hidden space-y-5">
            {/* Account */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Account</h2>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden divide-y divide-[var(--border-color)]">
                <div className="flex items-center gap-3 p-4">
                  <div className="grid h-12 w-12 place-items-center rounded-full text-base font-bold shrink-0" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
                    {role === 'caregiver' ? 'HJ' : patientName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{role === 'caregiver' ? 'Henry James' : patientName}</p>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{userEmail || 'helen@example.com'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setTab('account'); setMobileSubpageOpen(true); }}
                  className="w-full min-h-[52px] flex items-center justify-between px-4 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <span className="flex items-center gap-3"><User className="w-4 h-4 text-[var(--accent-primary)]" /> View & Edit Profile</span>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                </button>
              </div>
            </section>

            {/* Health & Connections */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Health & Connections</h2>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden divide-y divide-[var(--border-color)]">
                {navItems
                  .filter((i) => ['safety', 'network', 'devices', 'notifications'].includes(i.id))
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setTab(item.id); setMobileSubpageOpen(true); }}
                        className="w-full min-h-[52px] flex items-center justify-between px-4 text-sm font-semibold text-[var(--text-primary)]"
                      >
                        <span className="flex items-center gap-3"><Icon className="w-4 h-4 text-[var(--accent-primary)]" /> {item.label}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                      </button>
                    );
                  })}
              </div>
            </section>

            {/* Personalisation */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Personalisation</h2>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden divide-y divide-[var(--border-color)]">
                {navItems
                  .filter((i) => ['appearance', 'accessibility'].includes(i.id))
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setTab(item.id); setMobileSubpageOpen(true); }}
                        className="w-full min-h-[52px] flex items-center justify-between px-4 text-sm font-semibold text-[var(--text-primary)]"
                      >
                        <span className="flex items-center gap-3"><Icon className="w-4 h-4 text-[var(--accent-primary)]" /> {item.label}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                      </button>
                    );
                  })}
              </div>
            </section>

            {/* Privacy & Support */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Privacy & Support</h2>
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden divide-y divide-[var(--border-color)]">
                {navItems
                  .filter((i) => ['privacy', 'support'].includes(i.id))
                  .map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setTab(item.id); setMobileSubpageOpen(true); }}
                        className="w-full min-h-[52px] flex items-center justify-between px-4 text-sm font-semibold text-[var(--text-primary)]"
                      >
                        <span className="flex items-center gap-3"><Icon className="w-4 h-4 text-[var(--accent-primary)]" /> {item.label}</span>
                        <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                      </button>
                    );
                  })}
                <button
                  type="button"
                  onClick={() => setConfirm({ title: 'Sign out?', description: 'This ends the current preview session.', label: 'Sign Out', action: () => store.signOut() })}
                  className="w-full min-h-[52px] flex items-center justify-between px-4 text-sm font-semibold text-[var(--status-alert)]"
                >
                  <span className="flex items-center gap-3"><LogOut className="w-4 h-4" /> Sign Out</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </div>
        )}

        <div className={`min-w-0 ${!mobileSubpageOpen ? 'hidden lg:block' : 'block'}`}>
          {/* Mobile Subpage Back Header */}
          <div className="lg:hidden mb-4 flex items-center gap-2 pb-3 border-b border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setMobileSubpageOpen(false)}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-2 -ml-2 text-sm font-semibold text-[var(--accent-primary)]"
            >
              <ArrowLeft className="w-4 h-4" />
              Settings
            </button>
            <span className="text-sm font-bold text-[var(--text-primary)]">
              / {navItems.find((i) => i.id === tab)?.label}
            </span>
          </div>
          {tab === 'account' && (editingProfile ? <EditProfileForm onClose={() => setEditingProfile(false)} /> : <div className="grid gap-4 md:grid-cols-2"><Card title="Personal Information" icon={User} action={<button type="button" onClick={() => setEditingProfile(true)} className="text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>Edit profile</button>}><div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-full text-lg font-bold" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>{role === 'caregiver' ? 'HJ' : patientName.slice(0, 2).toUpperCase()}</div><div className="min-w-0"><p className="font-bold">{role === 'caregiver' ? 'Henry James' : patientName}</p><p className="truncate text-xs" style={{ color: 'var(--text-secondary)' }}>{userEmail}</p></div></div><dl className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><dt style={{ color: 'var(--text-secondary)' }}>Phone</dt><dd className="mt-1 font-semibold">Not set</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Language</dt><dd className="mt-1 font-semibold">English</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Time zone</dt><dd className="mt-1 font-semibold">Asia/Kolkata</dd></div></dl></Card><Card title="Account Security" icon={Lock}><div className="space-y-3 text-sm"><button type="button" className="flex min-h-11 w-full items-center justify-between rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Change Password <ChevronRight className="h-4 w-4" /></button><div className="flex justify-between text-xs"><span style={{ color: 'var(--text-secondary)' }}>Email verification</span><strong style={{ color: 'var(--status-watch)' }}>Backend required</strong></div><div className="flex justify-between text-xs"><span style={{ color: 'var(--text-secondary)' }}>Two-factor authentication</span><strong>Not configured</strong></div></div></Card><Card title="Account Actions" icon={Trash2} action={<LogOut className="h-4 w-4" />}><div className="grid gap-2"><button type="button" onClick={() => setConfirm({ title: 'Sign out?', description: 'This ends the current preview session.', label: 'Sign Out', action: () => store.signOut() })} className="min-h-11 rounded-lg border px-3 text-left text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Sign Out</button><button type="button" onClick={() => setConfirm({ title: 'Sign out and clear local cache?', description: 'Locally cached health snapshots and queued offline actions will be removed.', label: 'Clear & Sign Out', action: () => store.signOut() })} className="min-h-11 rounded-lg border px-3 text-left text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Sign Out and Clear Local Cache</button><button type="button" onClick={() => setConfirm({ title: 'Delete account?', description: 'Permanent cloud deletion requires backend support and confirmation.', label: 'Delete Account', action: () => undefined })} className="min-h-11 rounded-lg border px-3 text-left text-xs font-bold" style={{ borderColor: 'var(--status-alert)', color: 'var(--status-alert)' }}>Delete Account</button></div></Card></div>)}

          {tab === 'safety' && role === 'patient' && <div className="grid gap-4 md:grid-cols-2"><Card title="Personal Monitoring" icon={HeartPulse}><dl className="grid grid-cols-2 gap-3 text-xs"><div><dt style={{ color: 'var(--text-secondary)' }}>Model version</dt><dd className="mt-1 font-bold">Personal v2.1</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Personalisation</dt><dd className="mt-1 font-bold">Calibrating</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>SpO2 baseline</dt><dd className="mt-1 font-bold">96%</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Heart-rate reference</dt><dd className="mt-1 font-bold">72 bpm</dd></div></dl><p className="mt-4 text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>The personalised engine uses authorised baseline data to support risk context. It is not a diagnostic system.</p></Card><Card title="Alert Preferences" icon={Bell}><div className="space-y-3"><div className="flex items-center justify-between gap-3 text-xs"><span>Elevated-risk alerts</span><strong style={{ color: 'var(--status-alert)' }}>Always enabled</strong></div><div className="flex items-center justify-between gap-3 text-xs"><span>Caregiver escalation</span><Toggle checked={consentPush} onChange={() => setConsentPush((value) => !value)} label="Caregiver escalation" /></div><p className="text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>Essential safety alerts cannot be silently disabled. False alarms can be reported only after clinically appropriate acknowledgement.</p></div></Card><Card title="Emergency Information" icon={Shield}><div className="space-y-3 text-xs"><div className="flex justify-between"><span>Primary contact</span><strong>{store.contacts[0]?.name ?? 'Not set'}</strong></div><div className="flex justify-between"><span>Emergency shortcut</span><a href="tel:112" className="font-bold" style={{ color: 'var(--status-alert)' }}>Call 112</a></div><Link to="/patient/contacts" className="flex min-h-11 items-center justify-between rounded-lg border px-3 font-bold" style={{ borderColor: 'var(--border-color)' }}>Manage contacts <ChevronRight className="h-4 w-4" /></Link></div></Card></div>}

          {tab === 'network' && role === 'patient' && <div className="grid gap-4 md:grid-cols-2"><Card title="Caregiver Network" icon={Users} action={<button type="button" onClick={() => setInviteOpen((value) => !value)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}><UserPlus className="h-4 w-4" />Invite Caregiver</button>}><div className="space-y-2">{linkedCaregivers.map((caregiver) => <div key={caregiver.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--border-color)' }}><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">{caregiver.name}</p><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{caregiver.relationship} · {caregiver.status}</p></div><button type="button" onClick={() => setConfirm({ title: `Revoke ${caregiver.name}'s access?`, description: 'This stops future authorised access when confirmed by the backend.', label: 'Revoke Access', action: () => store.revokeCaregiver(caregiver.id) })} className="text-xs font-bold" style={{ color: 'var(--status-alert)' }}>Revoke</button></div></div>)}</div></Card>{inviteOpen && <Card title="Invite Caregiver" icon={UserPlus}><form className="space-y-3" onSubmit={(event) => event.preventDefault()}><div className="grid grid-cols-2 gap-2"><label className="text-xs">Name<input className="mt-1 w-full min-h-10 rounded-lg border px-3" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></label><label className="text-xs">Email<input type="email" className="mt-1 w-full min-h-10 rounded-lg border px-3" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></label></div><label className="block text-xs">Relationship<input className="mt-1 w-full min-h-10 rounded-lg border px-3" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} /></label><div className="grid grid-cols-2 gap-2 text-xs"><label>Contact priority<select className="mt-1 w-full min-h-10 rounded-lg border px-3" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }}><option>Primary</option><option>Secondary</option></select></label><label>Access<select className="mt-1 w-full min-h-10 rounded-lg border px-3" style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }}><option>Monitoring + alerts</option><option>Monitoring only</option></select></label></div><p className="text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>The caregiver may receive monitoring status, authorised readings, alert history and enabled notifications only.</p><button type="button" className="min-h-11 w-full rounded-lg text-xs font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }} onClick={() => setConfirm({ title: 'Invitation backend required', description: 'No invitation was sent or created because this frontend has no validated invitation backend integration.', label: 'Understood', action: () => undefined })}>Create Invitation</button></form></Card>}</div>}

          {tab === 'network' && role === 'caregiver' && <div className="grid gap-4 md:grid-cols-2">{linkedPatients.map((patient) => <Card key={patient.id} title={patient.name} icon={Users}><div className="grid grid-cols-2 gap-3 text-xs"><div><p style={{ color: 'var(--text-secondary)' }}>Relationship</p><strong>Caregiver</strong></div><div><p style={{ color: 'var(--text-secondary)' }}>Connection</p><strong style={{ color: patient.deviceConnected ? 'var(--status-ok)' : 'var(--status-offline)' }}>{patient.deviceConnected ? 'Connected' : 'Offline'}</strong></div><div><p style={{ color: 'var(--text-secondary)' }}>Granted access</p><strong>Monitoring + alerts</strong></div><div><p style={{ color: 'var(--text-secondary)' }}>Notifications</p><strong>Not configured</strong></div></div><button type="button" onClick={() => setConfirm({ title: `Leave ${patient.name}'s care network?`, description: 'Your authorised access will end only after backend confirmation.', label: 'Leave Care Network', action: () => undefined })} className="mt-4 min-h-10 w-full rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--status-alert)', color: 'var(--status-alert)' }}>Leave Care Network</button></Card>)}</div>}

          {tab === 'devices' && role === 'patient' && <div className="space-y-4"><div className="grid gap-4 md:grid-cols-2"><Card title="Device Overview" icon={Watch}><div className="flex items-center gap-4"><div className="grid h-20 w-20 place-items-center rounded-xl border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}><Watch className="h-10 w-10" style={{ color: 'var(--accent-primary)' }} /></div><div><p className="font-bold">{device.name}</p><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>Identifier available on device package</p><p className="mt-2 text-xs font-bold" style={{ color: device.connected ? 'var(--status-ok)' : 'var(--status-offline)' }}>{device.connected ? 'Connected' : 'Disconnected'}</p></div></div></Card><Card title="Battery" icon={Laptop}><div className="flex items-end justify-between"><strong className="text-2xl">{device.battery}%</strong><span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Charging status unavailable</span></div><div className="mt-3 h-2 rounded-full" style={{ backgroundColor: 'var(--bg-secondary)' }}><div className="h-2 rounded-full" style={{ width: `${device.battery}%`, backgroundColor: 'var(--status-ok)' }} /></div></Card><Card title="Connectivity" icon={Wifi}><dl className="grid grid-cols-2 gap-3 text-xs"><div><dt style={{ color: 'var(--text-secondary)' }}>Wi-Fi</dt><dd className="mt-1 font-bold">{device.wifiConnected ? device.wifiSsid : 'Disconnected'}</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Signal</dt><dd className="mt-1 font-bold">{device.signal}</dd></div><div className="col-span-2"><dt style={{ color: 'var(--text-secondary)' }}>Last successful sync</dt><dd className="mt-1 font-bold">{new Date(device.lastSync).toLocaleString()}</dd></div></dl></Card><Card title="Firmware and Model" icon={Smartphone}><dl className="grid grid-cols-2 gap-3 text-xs"><div><dt style={{ color: 'var(--text-secondary)' }}>Firmware</dt><dd className="mt-1 font-bold">{device.firmwareVersion}</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Active model</dt><dd className="mt-1 font-bold">{device.modelVersion}</dd></div></dl></Card><Card title="Device Actions" icon={Watch}><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setDeviceView('pair')} className="min-h-10 rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Pair New Device</button><button type="button" onClick={() => setDeviceView('rename')} className="min-h-10 rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Rename</button><button type="button" onClick={() => setDeviceView('diagnostics')} className="min-h-10 rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Troubleshoot</button><button type="button" onClick={() => setConfirm({ title: 'Unpair this watch?', description: 'Live monitoring will stop immediately. Historical readings remain in your account unless deleted.', label: 'Unpair Device', action: () => store.unpairDevice() })} className="min-h-10 rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--status-alert)', color: 'var(--status-alert)' }}>Unpair Device</button></div></Card></div>{deviceView === 'pair' && <DevicePairingWizard onClose={() => setDeviceView(null)} />}{deviceView === 'diagnostics' && <DeviceDiagnostics onClose={() => setDeviceView(null)} />}{deviceView === 'rename' && <Card title="Rename Device" icon={Watch}><div className="space-y-3"><label className="block text-xs font-semibold">Device Name<input type="text" value={deviceNameInput} onChange={(e) => setDeviceNameInput(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-input)' }} /></label>{deviceRenameNotice && <p className="text-xs" style={{ color: 'var(--status-watch)' }}>{deviceRenameNotice}</p>}<div className="flex gap-2"><button type="button" onClick={() => setDeviceRenameNotice('Device rename requires backend device-registry confirmation.')} className="rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Save</button><button type="button" onClick={() => { setDeviceView(null); setDeviceRenameNotice(null); }} className="rounded-xl border px-4 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-color)' }}>Cancel</button></div></div></Card>}</div>}

          {tab === 'notifications' && <div className="grid gap-4 md:grid-cols-2"><Card title="Notification Channels" icon={Bell}><div className="space-y-3 text-sm">{['Critical health alerts', 'Elevated-risk warnings', 'Caregiver messages', 'Device disconnected', 'Low battery', 'Synchronisation failures', 'Calibration updates', 'Caregiver invitations'].map((item) => <div key={item} className="flex items-center justify-between gap-3 text-xs"><span>{item}</span><Toggle checked={item === 'Critical health alerts' || item === 'Elevated-risk warnings'} onChange={() => undefined} label={item} /></div>)}</div></Card><Card title="Delivery Setup" icon={Smartphone}><div className="space-y-3 text-xs"><div className="flex items-center justify-between"><span>Browser permission</span><strong>{typeof Notification !== 'undefined' ? Notification.permission : 'Unsupported'}</strong></div><label className="flex items-center justify-between"><span>Web push</span><Toggle checked={consentPush} onChange={() => setConsentPush((value) => !value)} label="Web push" /></label><label className="flex items-center justify-between"><span>Email</span><Toggle checked={consentEmail} onChange={() => setConsentEmail((value) => !value)} label="Email notifications" /></label><button type="button" className="min-h-10 w-full rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Send Test Notification</button><p style={{ color: 'var(--text-secondary)' }}>Critical alerts are never silently suppressed by quiet hours.</p></div></Card></div>}

          {tab === 'appearance' && <ThemeGallery />}

          {tab === 'accessibility' && <div className="grid gap-4 md:grid-cols-2"><Card title="Text Size" icon={Accessibility}><div className="grid grid-cols-3 gap-2">{(['normal', 'large', 'xlarge'] as TextSize[]).map((size) => <button key={size} type="button" onClick={() => store.setTextSize(size)} className="min-h-11 rounded-lg border text-xs font-bold" style={{ borderColor: textSize === size ? 'var(--accent-primary)' : 'var(--border-color)', backgroundColor: textSize === size ? 'var(--accent-soft)' : 'var(--bg-secondary)' }}>{size === 'xlarge' ? 'Extra Large' : size}</button>)}</div><div className="mt-4 rounded-lg border p-3" style={{ borderColor: 'var(--border-color)' }}><p style={{ fontSize: textSize === 'xlarge' ? '20px' : textSize === 'large' ? '17px' : '14px' }}>Live typography preview</p></div></Card><Card title="High Contrast" icon={Shield}><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-bold">Stronger borders and focus</p><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>Emergency meanings remain unchanged.</p></div><Toggle checked={highContrast} onChange={() => store.setHighContrast(!highContrast)} label="High contrast" /></div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg border p-3 text-xs" style={{ borderColor: 'var(--border-color)' }}>Normal preview</div><div className="rounded-lg border-2 p-3 text-xs font-bold" style={{ borderColor: highContrast ? '#64748B' : 'var(--border-color)' }}>High contrast preview</div></div></Card><Card title="Motion" icon={Laptop}><div className="flex items-center justify-between"><div><p className="text-sm font-bold">Reduce animations</p><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>System reduced-motion remains respected.</p></div><Toggle checked={motionReduced} onChange={() => setMotionReduced((value) => !value)} label="Reduce animations" /></div></Card><Card title="Charts and Feedback" icon={Bell}><p className="text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>Use larger axis labels, thicker chart lines, high-contrast markers and tabular data. Watch vibration and notification sound remain device-supported.</p><button type="button" className="mt-3 min-h-10 w-full rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Test Feedback</button></Card></div>}

          {tab === 'privacy' && <div className="space-y-4"><DataSharingCard /><ConsentCard /><ConsentHistory /><StorageManagementCard /></div>}

          {tab === 'support' && <div className="space-y-4"><div className="grid gap-4 md:grid-cols-2"><Card title="About BREATH" icon={Shield} action={<BrandLogo size={52} showName={false} />}><p className="text-sm font-bold">BREATH — Biometric Real-time Early Asthma Threat Handler</p><dl className="mt-3 grid grid-cols-2 gap-3 text-xs"><div><dt style={{ color: 'var(--text-secondary)' }}>Application</dt><dd className="mt-1 font-bold">1.0.0 preview</dd></div><div><dt style={{ color: 'var(--text-secondary)' }}>Firmware</dt><dd className="mt-1 font-bold">{device.firmwareVersion}</dd></div></dl></Card><Card title="Safety Disclaimer" icon={Shield}><p className="text-xs leading-6" style={{ color: 'var(--text-secondary)' }}>BREATH is a respiratory monitoring and early-warning support system. It is not a medical device, diagnostic tool or emergency service. Do not delay seeking medical assistance based on application readings.</p><a href="tel:112" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg text-xs font-bold" style={{ backgroundColor: 'var(--status-alert)', color: '#FFFFFF' }}>Call 112 for emergencies in India</a></Card></div><TroubleshootingGuide /></div>}
        </div>
      </div>

      <ConfirmationDialog open={Boolean(confirm)} title={confirm?.title ?? ''} description={confirm?.description ?? ''} confirmLabel={confirm?.label ?? 'Confirm'} destructive onConfirm={() => { confirm?.action(); setConfirm(null); }} onCancel={() => setConfirm(null)} />
    </div>
  );
}
