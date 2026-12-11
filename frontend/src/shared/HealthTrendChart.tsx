import { useState } from 'react';
import { AlertTriangle, Table2 } from 'lucide-react';
import type { AlertIncident, VitalReading } from '../types/breath';
import type { TimeRangeKey } from '../mocks/data';

interface HealthTrendChartProps {
  data: VitalReading[];
  metric: 'spo2' | 'heartRate' | 'respRate';
  unit: string;
  label: string;
  color: string;
  range?: TimeRangeKey;
  height?: number;
  baseline?: number;
  baselineBand?: [number, number];
  alerts?: AlertIncident[];
  showDataToggle?: boolean;
}

function formatXAxisTime(iso: string, range: TimeRangeKey): string {
  const d = new Date(iso);
  if (range === '7d') {
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function HealthTrendChart({
  data,
  metric,
  unit,
  label,
  color,
  range = '1h',
  height = 170,
  baseline,
  baselineBand,
  alerts = [],
  showDataToggle = false,
}: HealthTrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [viewTable, setViewTable] = useState(false);

  const width = 560;
  const padLeft = 44;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const valid = data.map((d) => d[metric]).filter((v): v is number => v !== null && v !== undefined);

  if (valid.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center text-xs"
        style={{
          height,
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-muted)',
        }}
        role="img"
        aria-label={`${label}: No measurements available`}
      >
        <p className="font-semibold">No measurements available</p>
        <p className="mt-1">Check watch skin contact or wait for next sync.</p>
      </div>
    );
  }

  // Dynamic domain with sensible physiological padding
  const rawMin = Math.min(...valid, ...(baseline !== undefined ? [baseline] : []), ...(baselineBand ? [baselineBand[0]] : []));
  const rawMax = Math.max(...valid, ...(baseline !== undefined ? [baseline] : []), ...(baselineBand ? [baselineBand[1]] : []));
  const minDomain = metric === 'spo2' ? Math.min(88, Math.floor(rawMin - 1)) : Math.floor(rawMin - 6);
  const maxDomain = metric === 'spo2' ? 100 : Math.ceil(rawMax + 6);
  const domainRange = maxDomain - minDomain || 1;

  const xForIdx = (idx: number) => padLeft + (idx / Math.max(data.length - 1, 1)) * plotW;
  const yForVal = (val: number) => padTop + plotH - ((val - minDomain) / domainRange) * plotH;

  // 4 evenly spaced Y ticks
  const yTicks = [0, 1, 2, 3].map((i) => Math.round(minDomain + (domainRange * i) / 3));

  // 4–5 evenly spaced X ticks
  const xTickIndices = Array.from(
    new Set([0, Math.floor((data.length - 1) * 0.33), Math.floor((data.length - 1) * 0.66), data.length - 1])
  );

  // Build line segments broken by null gaps
  const segments: string[] = [];
  let currentPath = '';
  data.forEach((pt, idx) => {
    const val = pt[metric];
    if (val === null || val === undefined) {
      if (currentPath) {
        segments.push(currentPath);
        currentPath = '';
      }
      return;
    }
    const x = xForIdx(idx);
    const y = yForVal(val);
    currentPath += currentPath ? ` L ${x.toFixed(1)} ${y.toFixed(1)}` : `M ${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  if (currentPath) segments.push(currentPath);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(padLeft, Math.min(width - padRight, relX));
    const idx = Math.round(((clamped - padLeft) / plotW) * (data.length - 1));
    setHoverIdx(Math.max(0, Math.min(data.length - 1, idx)));
  };

  const hoveredPoint = hoverIdx !== null ? data[hoverIdx] : null;
  const hoveredVal = hoveredPoint ? hoveredPoint[metric] : null;

  return (
    <div className="space-y-2">
      {showDataToggle && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setViewTable((v) => !v)}
            style={{ color: 'var(--accent-primary)' }}
            className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>{viewTable ? 'View Chart' : 'View Data'}</span>
          </button>
        </div>
      )}

      {viewTable ? (
        <div className="max-h-52 overflow-y-auto rounded-lg border text-xs" style={{ borderColor: 'var(--border-color)' }}>
          <table className="w-full text-left">
            <thead style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">{label} ({unit})</th>
                <th className="px-3 py-2">Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {data.map((row, i) => (
                <tr key={i}>
                  <td className="px-3 py-1.5 tabular-nums">{formatXAxisTime(row.timestamp, range)}</td>
                  <td className="px-3 py-1.5 font-semibold tabular-nums">
                    {row[metric] !== null && row[metric] !== undefined ? `${row[metric]} ${unit}` : '— (Gap)'}
                  </td>
                  <td className="px-3 py-1.5 capitalize" style={{ color: 'var(--text-secondary)' }}>
                    {row.signalQuality.replace('_', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full overflow-visible touch-none select-none"
            style={{ height }}
            role="img"
            aria-label={`${label} chart over ${range}`}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal gridlines + Y-axis labels */}
            {yTicks.map((tick) => {
              const y = yForVal(tick);
              return (
                <g key={tick}>
                  <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--chart-grid)" strokeWidth={1} />
                  <text
                    x={padLeft - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--chart-axis)"
                    className="tabular-nums"
                  >
                    {tick}
                    {metric === 'spo2' ? '%' : ''}
                  </text>
                </g>
              );
            })}

            {/* Optional Shaded Reference Band */}
            {baselineBand && (
              <rect
                x={padLeft}
                y={yForVal(baselineBand[1])}
                width={plotW}
                height={Math.max(2, yForVal(baselineBand[0]) - yForVal(baselineBand[1]))}
                fill={color}
                fillOpacity={0.1}
              />
            )}

            {/* Personal Baseline Dashed Line */}
            {baseline !== undefined && (
              <g>
                <line
                  x1={padLeft}
                  y1={yForVal(baseline)}
                  x2={width - padRight}
                  y2={yForVal(baseline)}
                  stroke={color}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                  strokeOpacity={0.75}
                />
                <text
                  x={width - padRight}
                  y={yForVal(baseline) - 4}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="600"
                  fill={color}
                >
                  Baseline {baseline}
                  {unit}
                </text>
              </g>
            )}

            {/* Alert Event Markers */}
            {alerts.slice(0, 2).map((al, idx) => {
              const markerIdx = Math.max(2, data.length - 4 - idx * 5);
              const mx = xForIdx(markerIdx);
              return (
                <g key={al.id}>
                  <line
                    x1={mx}
                    y1={padTop}
                    x2={mx}
                    y2={padTop + plotH}
                    stroke="var(--chart-alert)"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                  <circle cx={mx} cy={padTop + 6} r={4} fill="var(--chart-alert)" />
                </g>
              );
            })}

            {/* Data Line Segments (broken at gaps) */}
            {segments.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* X-Axis Timestamps */}
            {xTickIndices.map((idx) => (
              <text
                key={idx}
                x={xForIdx(idx)}
                y={height - 6}
                textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
                fontSize="11"
                fill="var(--chart-axis)"
                className="tabular-nums"
              >
                {formatXAxisTime(data[idx].timestamp, range)}
              </text>
            ))}

            {/* Interactive Crosshair */}
            {hoverIdx !== null && (
              <g>
                <line
                  x1={xForIdx(hoverIdx)}
                  y1={padTop}
                  x2={xForIdx(hoverIdx)}
                  y2={padTop + plotH}
                  stroke="var(--text-muted)"
                  strokeWidth={1}
                  strokeDasharray="2 2"
                />
                {hoveredVal !== null && hoveredVal !== undefined && (
                  <circle
                    cx={xForIdx(hoverIdx)}
                    cy={yForVal(hoveredVal)}
                    r={4.5}
                    fill={color}
                    stroke="var(--bg-surface)"
                    strokeWidth={2}
                  />
                )}
              </g>
            )}
          </svg>

          {/* Accessible Tooltip */}
          {hoveredPoint && hoverIdx !== null && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
              className="mt-2 rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-3 shadow-sm"
            >
              <span className="font-semibold tabular-nums">
                {formatXAxisTime(hoveredPoint.timestamp, range)}
              </span>
              <span className="font-bold tabular-nums" style={{ color }}>
                {hoveredVal !== null && hoveredVal !== undefined ? `${hoveredVal} ${unit}` : 'No contact (Gap)'}
              </span>
              {baseline !== undefined && hoveredVal !== null && hoveredVal !== undefined && (
                <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  vs baseline: {hoveredVal - baseline >= 0 ? '+' : ''}
                  {hoveredVal - baseline} {unit}
                </span>
              )}
              <span className="capitalize" style={{ color: 'var(--text-muted)' }}>
                Quality: {hoveredPoint.signalQuality.replace('_', ' ')}
              </span>
            </div>
          )}

          {alerts.length > 0 && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--chart-alert)' }}>
              <AlertTriangle className="h-3 w-3" />
              <span>Dashed red markers indicate recorded alert events.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
