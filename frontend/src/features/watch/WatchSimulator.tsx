import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Heart, QrCode, Wifi } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';

type WatchScreen = 'home' | 'alert' | 'wifi';
type WatchTheme = 'Ocean Calm' | 'Forest Green' | 'Sunset Glow' | 'Pink' | 'Midnight Purple';

interface ThemeConfig {
  tagline: string;
  bgStyle: string;
  textClass: string;
  subTextClass: string;
  accentClass: string;
  pillBg: string;
  pillText: string;
  swatches: string[];
}

const THEMES: Record<WatchTheme, ThemeConfig> = {
  'Ocean Calm': {
    tagline: 'Cool. Calm. Reassuring.',
    bgStyle: 'linear-gradient(145deg, #03121e 0%, #072a42 100%)',
    textClass: 'text-white',
    subTextClass: 'text-sky-200/75',
    accentClass: 'text-sky-400',
    pillBg: 'bg-[#0b4a6f]',
    pillText: 'text-white',
    swatches: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'],
  },
  'Forest Green': {
    tagline: 'Natural. Balanced. Fresh.',
    bgStyle: 'linear-gradient(145deg, #03140c 0%, #082e1c 100%)',
    textClass: 'text-white',
    subTextClass: 'text-emerald-200/75',
    accentClass: 'text-emerald-400',
    pillBg: 'bg-[#0d5c3a]',
    pillText: 'text-white',
    swatches: ['#16a34a', '#22c55e', '#4ade80', '#bef264'],
  },
  'Sunset Glow': {
    tagline: 'Warm. Energetic. Uplifting.',
    bgStyle: 'linear-gradient(145deg, #ffe5cc 0%, #ffd1a9 100%)',
    textClass: 'text-gray-900',
    subTextClass: 'text-orange-950/75',
    accentClass: 'text-orange-700',
    pillBg: 'bg-[#ff8a65]',
    pillText: 'text-gray-900',
    swatches: ['#ea580c', '#fb923c', '#fdba74', '#fed7aa'],
  },
  Pink: {
    tagline: 'Gentle. Positive. You.',
    bgStyle: 'linear-gradient(145deg, #1e0514 0%, #4a0d2e 100%)',
    textClass: 'text-white',
    subTextClass: 'text-pink-200/75',
    accentClass: 'text-pink-400',
    pillBg: 'bg-[#db4d7e]',
    pillText: 'text-white',
    swatches: ['#ec4899', '#f472b6', '#be185d', '#fbcfe8'],
  },
  'Midnight Purple': {
    tagline: 'Bold. Modern. Expressive.',
    bgStyle: 'linear-gradient(145deg, #0a051e 0%, #1e1147 100%)',
    textClass: 'text-white',
    subTextClass: 'text-violet-200/75',
    accentClass: 'text-violet-400',
    pillBg: 'bg-[#5b42d6]',
    pillText: 'text-white',
    swatches: ['#4f46e5', '#6366f1', '#8b5cf6', '#c4b5fd'],
  },
};

export function WatchSimulator() {
  const { currentSpo2, currentHr, riskState, device } = useBreathStore();
  const [screen, setScreen] = useState<WatchScreen>('home');
  const [theme, setTheme] = useState<WatchTheme>('Ocean Calm');

  const isAlert = screen === 'alert' || riskState === 'ALERT';
  const cfg = THEMES[theme];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Watch UI Simulator (240 × 280)</h1>
        <p className="text-xs text-gray-400">
          Interactive preview of the 5 smartwatch themes. Accent themes never alter alert colours.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['home', 'alert', 'wifi'] as WatchScreen[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScreen(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize border ${
              screen === s ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300' : 'border-gray-800 bg-[#111820] text-gray-400'
            }`}
          >
            {s === 'wifi' ? 'Wi-Fi QR Setup' : s}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(THEMES) as WatchTheme[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTheme(t)}
            className={`rounded-xl px-3 py-1.5 text-xs border transition-colors ${
              theme === t
                ? 'border-cyan-400 bg-cyan-500/15 text-white font-semibold'
                : 'border-gray-800 bg-[#111820] text-gray-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Watch Bezel */}
      <div className="flex flex-col items-center py-4 gap-3">
        <div
          style={!isAlert ? { background: cfg.bgStyle } : undefined}
          className={`relative overflow-hidden w-[240px] h-[280px] rounded-[40px] border-4 border-gray-700 p-4 flex flex-col justify-between shadow-2xl ${
            isAlert ? 'bg-red-500 text-black' : cfg.textClass
          }`}
        >
          {/* Top Status */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold">
            <span className={isAlert ? 'text-black' : cfg.accentClass}>BREATH</span>
            <span>10:24</span>
          </div>

          {/* Center Content */}
          {isAlert ? (
            <div className="relative z-10 text-center space-y-1">
              <div className="inline-flex items-center gap-1 text-xs font-bold uppercase">
                <AlertTriangle className="h-4 w-4" /> Low SpO₂
              </div>
              <div className="text-5xl font-black">{currentSpo2 ?? 88}%</div>
              <div className="text-xs font-bold">HR: {currentHr ?? 122} bpm</div>
              <div className="mt-2 rounded-lg bg-black px-2 py-1 text-[10px] font-bold text-white">
                Press: OK • Hold: False Alarm
              </div>
            </div>
          ) : screen === 'wifi' ? (
            <div className="relative z-10 text-center space-y-2">
              <div className="text-xs font-semibold flex items-center justify-center gap-1">
                <Wifi className={`h-3.5 w-3.5 ${cfg.accentClass}`} /> Set-up WiFi
              </div>
              <div className="mx-auto w-24 h-24 rounded-xl bg-white p-2 flex items-center justify-center text-black">
                <QrCode className="w-20 h-20" />
              </div>
              <div className={`text-[10px] ${cfg.subTextClass}`}>BREATH-AP • 192.168.4.1</div>
            </div>
          ) : (
            <div className="relative z-10 space-y-2">
              <div>
                <div className={`text-[11px] ${cfg.subTextClass}`}>SpO₂</div>
                <div className="text-5xl font-bold leading-none">{currentSpo2 ?? '—'}%</div>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-medium">
                <Heart className={`h-3.5 w-3.5 ${cfg.accentClass} fill-current`} />
                <span>HR {currentHr ?? '—'} bpm</span>
              </div>
              <div className={`inline-flex w-full items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${cfg.pillBg} ${cfg.pillText}`}>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{riskState}</span>
              </div>
            </div>
          )}

          {/* Bottom Strip */}
          <div className={`relative z-10 flex items-center justify-between text-[10px] ${isAlert ? 'text-black font-bold' : cfg.subTextClass}`}>
            <span>Bat {device.battery}%</span>
            <span>{device.signal}</span>
          </div>
        </div>

        <div className="text-center">
          <div className="text-sm font-semibold text-white">{theme}</div>
          <div className="text-xs text-gray-400">{cfg.tagline}</div>
          <div className="mt-1.5 flex justify-center gap-1.5">
            {cfg.swatches.map((hex) => (
              <span key={hex} className="h-3 w-3 rounded-full border border-white/20" style={{ backgroundColor: hex }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
