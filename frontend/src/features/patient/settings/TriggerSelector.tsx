import React from 'react';

const KNOWN_TRIGGERS = [
  'Pollen',
  'Dust mites',
  'Cold air',
  'Exercise',
  'Smoke / Pollution',
  'Pet dander',
  'Strong fragrances',
  'Humidity',
];

interface TriggerSelectorProps {
  selected: string[];
  onChange: (next: string[]) => void;
}

export const TriggerSelector: React.FC<TriggerSelectorProps> = ({ selected, onChange }) => {
  const toggle = (trigger: string) => {
    if (selected.includes(trigger)) {
      onChange(selected.filter((t) => t !== trigger));
    } else {
      onChange([...selected, trigger]);
    }
  };

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Known asthma triggers">
      {KNOWN_TRIGGERS.map((trigger) => {
        const active = selected.includes(trigger);
        return (
          <button
            key={trigger}
            type="button"
            onClick={() => toggle(trigger)}
            aria-pressed={active}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              active
                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-input)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {trigger}
          </button>
        );
      })}
    </div>
  );
};
