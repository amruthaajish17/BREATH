import type { VitalReading } from '../types/breath';

interface SparklineChartProps {
  data: VitalReading[];
  metric: 'spo2' | 'heartRate' | 'respRate';
  color?: string;
  height?: number;
  label: string;
}

export function SparklineChart({
  data,
  metric,
  color = 'var(--accent-primary)',
  height = 88,
  label,
}: SparklineChartProps) {
  const width = 320;
  const pad = 8;
  const values = data.map((d) => d[metric] ?? null);
  const valid = values.filter((v): v is number => v !== null);

  if (valid.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed text-xs"
        style={{
          height,
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-muted)',
        }}
        role="img"
        aria-label={`${label}: No sensor data available`}
      >
        No contact — data gap
      </div>
    );
  }

  const min = Math.min(...valid) - 2;
  const max = Math.max(...valid) + 2;
  const range = max - min || 1;

  const segments: string[] = [];
  let currentPath = '';

  data.forEach((point, idx) => {
    const val = point[metric];
    const x = pad + (idx / Math.max(data.length - 1, 1)) * (width - pad * 2);
    if (val === null || val === undefined) {
      if (currentPath) {
        segments.push(currentPath);
        currentPath = '';
      }
      return;
    }
    const y = height - pad - ((val - min) / range) * (height - pad * 2);
    currentPath += currentPath ? ` L ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  if (currentPath) segments.push(currentPath);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        role="img"
        aria-label={`${label} trend chart`}
      >
        <line
          x1={pad}
          y1={height / 2}
          x2={width - pad}
          y2={height / 2}
          stroke="var(--border-color)"
          strokeDasharray="3 3"
        />
        {segments.map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
        <span>{new Date(data[0].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        <span>Gaps shown as breaks</span>
        <span>{new Date(data[data.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </div>
  );
}
