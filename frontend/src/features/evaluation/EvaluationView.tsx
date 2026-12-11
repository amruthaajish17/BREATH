import { EVALUATION_METRICS } from '../../mocks/data';

export function EvaluationView() {
  const { personalizedVsStatic, esp32Benchmarks } = EVALUATION_METRICS;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>
          Reviewer / Clinician View
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Model & Edge Evaluation
        </h1>
        <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
          Reproducible comparison of personalized edge-cloud recalibration vs. static population baseline.
        </p>
      </div>

      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-xl border p-5 overflow-x-auto"
      >
        <h2 className="text-base font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Personalized vs. Static Population Model
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              <th className="pb-2.5">Metric</th>
              <th className="pb-2.5">Personalized (7d EWMA + Platt)</th>
              <th className="pb-2.5">Static Population</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {personalizedVsStatic.map((row) => (
              <tr key={row.metric}>
                <td className="py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{row.metric}</td>
                <td className="py-3 font-bold tabular-nums" style={{ color: 'var(--status-ok)' }}>{row.personalized}</td>
                <td className="py-3 tabular-nums" style={{ color: 'var(--text-secondary)' }}>{row.staticModel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border p-4">
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>ESP32 Inference Latency</div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
            {esp32Benchmarks.inferenceLatencyMs} ms
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>Target &lt; 5 ms</div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border p-4">
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Flash Footprint</div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {esp32Benchmarks.flashFootprintKB} KB
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>emlearn C export</div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border p-4">
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>RAM Usage</div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {esp32Benchmarks.ramUsageKB} KB
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>FreeRTOS UI + ML</div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border p-4">
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Battery Discharge</div>
          <div className="mt-1 text-3xl font-bold tabular-nums" style={{ color: 'var(--status-ok)' }}>
            {esp32Benchmarks.batteryLifeHours} hrs
          </div>
          <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>Backlight off default</div>
        </div>
      </div>
    </div>
  );
}
