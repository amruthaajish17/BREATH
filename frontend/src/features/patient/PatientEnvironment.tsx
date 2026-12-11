import { Wind, Thermometer, Droplets } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import { BentoCard, BentoGrid, PageHeader } from '../../shared/BentoGrid';

export function PatientEnvironment() {
  const { environment } = useBreathStore();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Environment"
        subtitle={`Source: ${environment.source} • Updated ${new Date(environment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
      />

      <BentoGrid>
        <BentoCard
          title="Air Quality (Relative)"
          action={<Wind className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />}
          className="md:col-span-2 xl:col-span-4"
        >
          <div className="text-4xl font-bold tabular-nums">{environment.aqiRelative}</div>
          <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Relative VOC/gas index from MQ135 sensor (not a regulatory AQI).
          </p>
        </BentoCard>

        <BentoCard
          title="Ambient Temperature"
          action={<Thermometer className="h-4 w-4" style={{ color: 'var(--status-watch)' }} />}
          className="md:col-span-2 xl:col-span-4"
        >
          <div className="text-4xl font-bold tabular-nums">{environment.temperatureC}°C</div>
          <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Warmed wrist ambient reading (DHT22), not body temperature.
          </p>
        </BentoCard>

        <BentoCard
          title="Humidity"
          action={<Droplets className="h-4 w-4" style={{ color: 'var(--status-sync)' }} />}
          className="md:col-span-2 xl:col-span-4"
        >
          <div className="text-4xl font-bold tabular-nums">{environment.humidityPercent}%</div>
          <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Relative ambient humidity.
          </p>
        </BentoCard>

        <BentoCard
          title="72-Hour Delayed Exposure Window"
          subtitle="Epidemiological lag-response model (Lag 2–3 days)"
          className="md:col-span-6 xl:col-span-12"
        >
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            BREATH tracks rolling 72-hour VOC/air-quality exposure to anticipate delayed airway inflammation and proactively adjust personal sensitivity thresholds when sustained pollution is detected.
          </p>
        </BentoCard>
      </BentoGrid>
    </div>
  );
}
