import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  HeartPulse,
  WifiOff,
  Users,
  Activity,
} from 'lucide-react';
import { BrandLogo } from '../../shared/BrandLogo';
import { useBreathStore } from '../../store/useBreathStore';
import type { UserRole } from '../../types/breath';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      {children}
    </label>
  );
}

const inputClass = 'w-full min-h-11 rounded-xl border px-3.5 py-2.5 text-sm outline-none';

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-page min-h-screen" style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}>
      {children}
    </div>
  );
}

export function SignInScreen() {
  const navigate = useNavigate();
  const { signIn, signInWithBackend, isOffline, toggleOffline } = useBreathStore();
  const [role, setRole] = useState<UserRole>('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  return (
    <AuthLayout>
      <main className="auth-shell grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="auth-brand-panel hidden lg:flex flex-col justify-between p-10 xl:p-14">
          <BrandLogo size={112} subtitle="Biometric Real-time Early Asthma Threat Handler" />
          <div className="max-w-xl">
            <h1 className="text-5xl xl:text-6xl font-extrabold leading-[1.02] tracking-tight">Breathe easier.<br />Stay connected.</h1>
            <p className="mt-5 max-w-lg text-base leading-7" style={{ color: 'var(--text-secondary)' }}>
              BREATH combines continuous wearable monitoring with personalised early-warning support for patients and their trusted caregivers.
            </p>
            <div className="mt-8 grid gap-3">
              {[
                [HeartPulse, 'Real-time vital monitoring'],
                [Activity, 'Personalised on-device risk assessment'],
                [Users, 'Connected caregiver network'],
              ].map(([Icon, text]) => {
                const FeatureIcon = Icon as typeof HeartPulse;
                return (
                  <div key={text as string} className="flex items-center gap-3 text-sm font-semibold">
                    <span className="grid h-9 w-9 place-items-center rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
                      <FeatureIcon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                    </span>
                    {text as string}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Respiratory monitoring and early-warning support</p>
        </section>

        <section className="flex items-center justify-center p-5 sm:p-8">
          <div className="w-full max-w-[460px]">
            <div className="mb-7 lg:hidden"><BrandLogo size={72} /></div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-primary)' }}>Secure account access</p>
              <h2 className="mt-2 text-3xl font-bold">Welcome back</h2>
            </div>

            {isOffline && (
              <div className="mt-5 rounded-xl border p-4" style={{ backgroundColor: 'var(--status-watch-bg)', borderColor: 'var(--status-watch-border)' }}>
                <div className="flex gap-3"><WifiOff className="h-5 w-5 shrink-0" /><div><p className="text-sm font-bold">You're offline. Sign in when connected.</p><button type="button" onClick={() => toggleOffline()} className="mt-2 text-xs font-bold underline">Check connection</button></div></div>
              </div>
            )}

            <form className="mt-7 space-y-4" onSubmit={async (event) => {
              event.preventDefault();
              setError('');
              if (!email || !password) {
                setError('Enter an email address and password.');
                return;
              }
              setLoading(true);
              try {
                const { role: accountRole } = await signInWithBackend(email, password);
                navigate(accountRole === 'caregiver' ? '/caregiver/home' : '/patient/home');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Unable to sign in.');
              } finally {
                setLoading(false);
              }
            }}>
              <fieldset>
                <legend className="mb-2 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Sign in as</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(['patient', 'caregiver'] as UserRole[]).map((option) => (
                    <button key={option} type="button" role="radio" aria-checked={role === option} onClick={() => setRole(option)}
                      className="min-h-11 rounded-xl border px-3 text-sm font-bold capitalize"
                      style={{ backgroundColor: role === option ? 'var(--accent-soft)' : 'var(--bg-surface)', borderColor: role === option ? 'var(--accent-primary)' : 'var(--border-color)', color: role === option ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field label="Email address"><input className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></Field>
              <Field label="Password">
                <div className="relative">
                  <input className={`${inputClass} pr-12`} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-2" style={{ color: 'var(--text-secondary)' }}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                </div>
              </Field>

              <div className="flex items-center justify-between gap-3 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember me</label>
                <Link to="/forgot-password" className="font-bold" style={{ color: 'var(--accent-primary)' }}>Forgot password?</Link>
              </div>

              {error && <div role="alert" className="rounded-xl border p-3 text-xs" style={{ backgroundColor: 'var(--status-watch-bg)', borderColor: 'var(--status-watch-border)', color: 'var(--text-primary)' }}>{error}</div>}

              <button type="submit" disabled={loading || isOffline} className="min-h-12 w-full rounded-xl text-sm font-bold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>{loading ? 'Checking account…' : 'Sign In'}</button>
            </form>

            <div className="mt-5 text-center text-sm"><span style={{ color: 'var(--text-secondary)' }}>New to BREATH? </span><Link to="/sign-up" className="font-bold" style={{ color: 'var(--accent-primary)' }}>Create account</Link></div>

            <div className="mt-6 rounded-xl border p-4" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
              <p className="text-sm font-bold">Received a caregiver invitation?</p>
              <p className="mt-1 text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>Open the invitation link in your email, or enter the code from the link.</p>
              <div className="mt-3 flex gap-2"><Link to="/invitation/sample" className="min-h-10 flex-1 inline-flex items-center justify-center rounded-lg border px-3 text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Open Invitation</Link><Link to="/invitation/code" className="min-h-10 flex-1 inline-flex items-center justify-center rounded-lg px-3 text-xs font-bold" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>Enter Code</Link></div>
            </div>

            <div className="mt-4 rounded-xl border p-3" style={{ borderColor: 'var(--border-color)' }}>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Interface preview mode. This is separate from real authentication.</p>
              <button type="button" onClick={() => { signIn(email || 'preview@breath.app', role); navigate(role === 'patient' ? '/patient/home' : '/caregiver/home'); }} className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>Enter demo preview <ChevronRight className="h-4 w-4" /></button>
            </div>

            <div className="mt-5 flex justify-between text-xs"><a href="tel:112" className="font-bold" style={{ color: 'var(--status-alert)' }}>Call 112 for emergencies</a><Link to="/offline" style={{ color: 'var(--text-secondary)' }}>Offline help</Link></div>
          </div>
        </section>
      </main>
    </AuthLayout>
  );
}

export function SignUpScreen() {
  const [consent, setConsent] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (!consent) { setError('Privacy and terms consent is required.'); return; }
    setError('Account registration is not available until an authentication backend is configured.');
  };
  return <AuthLayout><main className="mx-auto min-h-screen max-w-xl px-5 py-8"><BrandLogo size={72} /><div className="mt-8"><p className="text-xs font-bold uppercase" style={{ color: 'var(--accent-primary)' }}>Patient account</p><h1 className="mt-2 text-3xl font-bold">Create your account</h1></div><form onSubmit={submit} className="mt-6 space-y-4"><Field label="Full name"><input className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></Field><Field label="Email address"><input type="email" className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></Field><Field label="Password"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} minLength={8} required /></Field><Field label="Confirm password"><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></Field><label className="flex gap-3 rounded-xl border p-4 text-xs leading-5" style={{ borderColor: 'var(--border-color)' }}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I have read and agree to the Privacy Policy and Terms of Use. I understand BREATH is not a medical device or emergency service.</span></label>{error && <p role="alert" className="rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--status-watch-border)', backgroundColor: 'var(--status-watch-bg)' }}>{error}</p>}<button type="submit" className="min-h-12 w-full rounded-xl text-sm font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Create Patient Account</button></form><Link to="/sign-in" className="mt-5 inline-block text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>Back to sign in</Link></main></AuthLayout>;
}

export function InvitationScreen() {
  const { token } = useParams();
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'landing' | 'consent' | 'success'>('landing');
  if (state === 'success') return <AuthLayout><main className="mx-auto flex min-h-screen max-w-lg items-center px-5"><div className="w-full"><BrandLogo size={72} /><div className="mt-8 rounded-xl border p-6" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}><span className="grid h-12 w-12 place-items-center rounded-full" style={{ backgroundColor: 'var(--status-ok-bg)', color: 'var(--status-ok)' }}><Check className="h-6 w-6" /></span><h1 className="mt-5 text-2xl font-bold">You're now a caregiver for Helen.</h1><p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>Confirmed access is applied only after backend validation. Notification setup is pending.</p><Link to="/caregiver/home" className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl text-sm font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Go to Caregiver Dashboard</Link></div></div></main></AuthLayout>;
  return <AuthLayout><main className="mx-auto flex min-h-screen max-w-lg items-center px-5"><div className="w-full"><BrandLogo size={72} /><div className="mt-8 rounded-xl border p-6" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}><p className="text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>Caregiver invitation</p><h1 className="mt-2 text-2xl font-bold">Helen invited you to be their caregiver.</h1><p className="mt-3 text-sm leading-6" style={{ color: 'var(--text-secondary)' }}>This invitation expires in 48 hours. Patient details remain hidden until the invitation is validated and you give consent.</p>{token === 'expired' && <p className="mt-4 text-sm font-bold" style={{ color: 'var(--status-alert)' }}>This invitation is expired or unavailable.</p>}{state === 'landing' ? <div className="mt-5 space-y-2"><Link to="/sign-in" className="flex min-h-11 items-center justify-between rounded-xl px-4 text-sm font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Sign In <ChevronRight className="h-4 w-4" /></Link><Link to="/sign-up" className="flex min-h-11 items-center justify-between rounded-xl border px-4 text-sm font-bold" style={{ borderColor: 'var(--border-color)' }}>Create Caregiver Account <ChevronRight className="h-4 w-4" /></Link><button type="button" onClick={() => setState('consent')} className="min-h-11 w-full text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>Review consent</button></div> : <div className="mt-5"><h2 className="text-sm font-bold">Caregiver consent</h2><p className="mt-2 text-xs leading-5" style={{ color: 'var(--text-secondary)' }}>If accepted, you may receive monitoring status, authorised readings, alert history, device freshness, relevant messages, and enabled notifications. BREATH is not a medical device or emergency service. For severe breathing difficulty, call 112 in India.</p><label className="mt-4 flex gap-3 text-xs"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I understand the access and notifications described above.</span></label><button type="button" disabled={!consent} onClick={() => setState('success')} className="mt-4 min-h-11 w-full rounded-xl text-sm font-bold disabled:opacity-40" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Accept Invitation</button><button type="button" className="mt-2 min-h-11 w-full text-sm font-bold" style={{ color: 'var(--status-alert)' }}>Decline Invitation</button></div>}</div></div></main></AuthLayout>;
}

export function PasswordResetScreen() {
  return <AuthLayout><main className="mx-auto flex min-h-screen max-w-md items-center px-5"><div className="w-full"><BrandLogo size={72} /><h1 className="mt-8 text-2xl font-bold">Reset your password</h1><p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>Enter your account email. This action requires a configured authentication backend.</p><form className="mt-5 space-y-3" onSubmit={(event) => event.preventDefault()}><Field label="Email address"><input type="email" className={inputClass} style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)' }} required /></Field><button className="min-h-11 w-full rounded-xl text-sm font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Send Reset Link</button></form><Link to="/sign-in" className="mt-5 inline-block text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>Back to sign in</Link></div></main></AuthLayout>;
}

export function OfflineAuthScreen() {
  const { toggleOffline } = useBreathStore();
  return <AuthLayout><main className="mx-auto flex min-h-screen max-w-md items-center px-5"><div className="w-full text-center"><BrandLogo size={88} className="justify-center" /><WifiOff className="mx-auto mt-8 h-12 w-12" style={{ color: 'var(--status-watch)' }} /><h1 className="mt-4 text-2xl font-bold">You're offline. Sign in when connected.</h1><p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>Pending alerts remain queued on this device and will redirect to the monitoring view after connection is restored.</p><button type="button" onClick={() => toggleOffline()} className="mt-5 min-h-11 w-full rounded-xl text-sm font-bold" style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}>Check Connection</button><a href="tel:112" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl border text-sm font-bold" style={{ borderColor: 'var(--status-alert)', color: 'var(--status-alert)' }}>Tap to call 112</a></div></main></AuthLayout>;
}