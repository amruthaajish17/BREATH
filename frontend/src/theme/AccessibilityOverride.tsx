import React from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { useBreathStore } from '../store/useBreathStore';

export const AccessibilityOverride: React.FC = () => {
  const highContrast = useBreathStore((s) => s.highContrast);
  const setHighContrast = useBreathStore((s) => s.setHighContrast);

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--accent-primary)] shrink-0">
          {highContrast ? <Eye className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Simplified High-Contrast Mode
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Removes decorative illustrations and gradients for maximum clinical legibility during respiratory distress.
          </p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={highContrast}
        onClick={() => setHighContrast(!highContrast)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          highContrast ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-color)]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
            highContrast ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
};
