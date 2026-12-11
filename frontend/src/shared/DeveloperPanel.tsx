import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, ChevronDown, ChevronUp, Code2, Watch, Wifi, WifiOff } from 'lucide-react';
import { useBreathStore } from '../store/useBreathStore';

export function DeveloperPanel() {
  const [open, setOpen] = useState(false);
  const { role, setRole, isOffline, toggleOffline, setSimulatedScenario } = useBreathStore();
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-20 left-4 md:bottom-4 md:left-auto md:right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-secondary)',
          }}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-md hover:opacity-90"
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>Demo Controls</span>
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      ) : (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
          className="w-80 rounded-xl border p-4 shadow-2xl space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              <Code2 className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
              Developer & Demo Panel
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close developer panel"
              style={{ color: 'var(--text-secondary)' }}
              className="p-1 hover:opacity-80"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          {/* Role Switcher */}
          <div>
            <div className="mb-1 font-medium" style={{ color: 'var(--text-secondary)' }}>
              Active Portal
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setRole('patient');
                  navigate('/patient/home');
                }}
                style={{
                  backgroundColor: role === 'patient' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  color: role === 'patient' ? '#000000' : 'var(--text-primary)',
                }}
                className="rounded-lg py-1.5 font-semibold"
              >
                Patient
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('caregiver');
                  navigate('/caregiver/home');
                }}
                style={{
                  backgroundColor: role === 'caregiver' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  color: role === 'caregiver' ? '#000000' : 'var(--text-primary)',
                }}
                className="rounded-lg py-1.5 font-semibold"
              >
                Caregiver
              </button>
            </div>
          </div>

          {/* Simulate State */}
          <div>
            <div className="mb-1 font-medium" style={{ color: 'var(--text-secondary)' }}>
              Simulate Health State
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['OK', 'Elevated Risk', 'ALERT', 'No Contact', 'Stale'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setSimulatedScenario(sc)}
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                  }}
                  className="rounded-md px-2 py-1 font-medium hover:opacity-80"
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          {/* Offline & Reviewer Tools */}
          <div className="pt-2 border-t flex flex-col gap-1.5" style={{ borderColor: 'var(--border-color)' }}>
            <button
              type="button"
              onClick={() => toggleOffline()}
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              className="flex items-center justify-between rounded-lg px-3 py-2 font-medium"
            >
              <span className="flex items-center gap-2">
                {isOffline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
                {isOffline ? 'Go Online (Replay Queue)' : 'Simulate Offline'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigate('/dev/watch-simulator');
                setOpen(false);
              }}
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-left"
            >
              <Watch className="h-3.5 w-3.5" />
              <span>Watch UI Simulator</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigate('/dev/evaluation');
                setOpen(false);
              }}
              style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 font-medium text-left"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Model Evaluation (Reviewer)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
