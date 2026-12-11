import { OctagonAlert, Phone } from 'lucide-react';
import type { AlertIncident } from '../types/breath';

interface ActiveAlertPanelProps {
  alert: AlertIncident;
  spo2: number | null;
  heartRate: number | null;
  onAcknowledge: () => void;
  onMarkFalseAlarm: () => void;
}

export function ActiveAlertPanel({
  alert,
  spo2,
  heartRate,
  onAcknowledge,
  onMarkFalseAlarm,
}: ActiveAlertPanelProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      style={{
        backgroundColor: 'var(--status-alert)',
        color: 'var(--status-alert-fg)',
      }}
      className="rounded-xl p-6 shadow-xl"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest">
            <OctagonAlert className="h-5 w-5" aria-hidden="true" />
            <span>Critical Health Alert • {alert.type}</span>
          </div>

          <div className="flex flex-wrap items-baseline gap-6 pt-1">
            <div>
              <div className="text-xs font-bold uppercase opacity-80">SpO₂</div>
              <div className="text-5xl sm:text-6xl font-black tabular-nums leading-none">
                {spo2 !== null ? `${spo2}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold uppercase opacity-80">Heart Rate</div>
              <div className="text-3xl sm:text-4xl font-extrabold tabular-nums leading-none">
                {heartRate !== null ? `${heartRate} bpm` : '—'}
              </div>
            </div>
          </div>

          <p className="text-base font-bold pt-1">{alert.reason}</p>
          <p className="text-xs font-medium opacity-85">
            This is an early-warning risk alert, not a medical diagnosis. Acknowledging logs your response without altering recorded readings.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
          <button
            type="button"
            onClick={onAcknowledge}
            className="min-h-[48px] rounded-xl bg-black px-6 py-3 text-sm font-bold text-white hover:bg-gray-900 transition-colors"
          >
            OK, Acknowledge Alert
          </button>
          <button
            type="button"
            onClick={onMarkFalseAlarm}
            className="min-h-[48px] rounded-xl border-2 border-current bg-transparent px-5 py-3 text-sm font-bold hover:bg-black/10 transition-colors"
          >
            Mark as False Alarm
          </button>
          <a
            href="tel:112"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border-2 border-current bg-transparent px-5 py-3 text-sm font-bold hover:bg-black/10 transition-colors"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Emergency: Call 112</span>
          </a>
        </div>
      </div>
    </section>
  );
}
