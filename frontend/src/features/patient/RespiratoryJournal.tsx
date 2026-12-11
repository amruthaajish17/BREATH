import React, { useState } from 'react';
import { BookHeart, PlusCircle, Wind } from 'lucide-react';
import { ThemedGreetingBanner } from '../../theme/ThemedGreetingBanner';
import { ThemedCard } from '../../theme/ThemedCard';
import type { JournalEntry } from '../../ml/contracts';

const SYMPTOM_OPTIONS = ['Breathlessness', 'Wheezing', 'Coughing', 'Chest tightness', 'Night-time symptoms'];
const TRIGGER_OPTIONS = ['Pollen', 'Cold air', 'Dust', 'Exercise', 'Smoke / PM2.5', 'Humidity'];

export const RespiratoryJournal: React.FC = () => {
  const [personalBestPef, setPersonalBestPef] = useState<number>(450);
  const [pefInput, setPefInput] = useState<string>('');
  const [puffsInput, setPuffsInput] = useState<string>('0');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const pefVal = pefInput.trim() ? Number(pefInput) : null;
    if (pefVal !== null && (Number.isNaN(pefVal) || pefVal < 50 || pefVal > 900)) {
      setError('Peak flow (PEF) must be between 50 and 900 L/min.');
      return;
    }
    const puffs = Math.max(0, Number(puffsInput) || 0);
    const entry: JournalEntry = {
      id: `j-${Date.now()}`,
      timestamp: new Date().toISOString(),
      pefLpm: pefVal,
      pefSource: 'manual_journal',
      reliefPuffs: puffs,
      inhalerSource: 'manual_journal',
      symptoms,
      triggers,
      notes: notes.trim(),
    };
    setEntries((prev) => [entry, ...prev]);
    setPefInput('');
    setPuffsInput('0');
    setSymptoms([]);
    setTriggers([]);
    setNotes('');
  };

  return (
    <div className="space-y-4">
      <ThemedGreetingBanner
        title="Respiratory Journal"
        subtitle="Log peak flow (PEF), rescue inhaler usage, symptoms, and suspected triggers. Manual journal entries are kept distinct from digital spirometer or smart-inhaler telemetry."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <ThemedCard className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookHeart className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">New Journal Entry</h2>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Personal Best PEF (L/min)</span>
                <input
                  type="number"
                  value={personalBestPef}
                  onChange={(e) => setPersonalBestPef(Number(e.target.value) || 450)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Peak Flow (L/min)</span>
                <input
                  type="number"
                  value={pefInput}
                  onChange={(e) => setPefInput(e.target.value)}
                  placeholder="e.g. 420"
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Relief Inhaler Puffs</span>
                <input
                  type="number"
                  min={0}
                  value={puffsInput}
                  onChange={(e) => setPuffsInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Symptoms</span>
              <div className="flex flex-wrap gap-2">
                {SYMPTOM_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleItem(symptoms, setSymptoms, s)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      symptoms.includes(s)
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Suspected Triggers</span>
              <div className="flex flex-wrap gap-2">
                {TRIGGER_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleItem(triggers, setTriggers, t)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      triggers.includes(t)
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional context..."
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs"
              />
            </label>

            {error && <p className="text-xs font-semibold text-[var(--status-alert)]">{error}</p>}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Save Journal Entry
            </button>
          </form>
        </ThemedCard>

        <ThemedCard className="lg:col-span-5 p-5 space-y-3" showIllustration>
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Historical Entries</h2>
          </div>
          {entries.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              No manual journal entries recorded yet. Saved entries appear here with their source label (`manual_journal`).
            </p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {entries.map((e) => (
                <div
                  key={e.id}
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold">
                    <span>{new Date(e.timestamp).toLocaleString()}</span>
                    <span className="text-[var(--accent-primary)]">
                      {e.pefLpm ? `${e.pefLpm} L/min (${Math.round((e.pefLpm / personalBestPef) * 100)}%)` : 'No PEF'}
                    </span>
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    Relief puffs: {e.reliefPuffs} • Source: {e.pefSource}
                  </p>
                  {e.symptoms.length > 0 && (
                    <p className="text-[var(--text-secondary)]">Symptoms: {e.symptoms.join(', ')}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </ThemedCard>
      </div>
    </div>
  );
};
