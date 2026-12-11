import React, { useState } from 'react';
import { AlertCircle, Paperclip, Send } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';

export const IssueReportForm: React.FC = () => {
  const { isOffline, device, riskState } = useBreathStore();
  const [category, setCategory] = useState('connectivity');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBackendNotice(null);

    if (subject.trim().length < 4) {
      setError('Please enter a subject of at least 4 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please describe the issue in at least 15 characters.');
      return;
    }

    // Honest pending-integration state: do not fabricate backend confirmation.
    setBackendNotice(
      isOffline
        ? 'You are currently offline. Issue submission requires an active support backend connection.'
        : 'Support ticket submission is pending backend integration. Your form input is validated, and no data was sent.'
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-primary)]">Issue Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="connectivity">Watch / Wi-Fi Connectivity</option>
            <option value="notifications">Notifications & Alerts</option>
            <option value="readings">Missing or Stale Readings</option>
            <option value="account">Account & Caregiver Access</option>
            <option value="other">Other Feedback</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-primary)]">Subject</span>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary of the issue"
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-semibold text-[var(--text-primary)]">Description</span>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what happened, what you expected, and any steps to reproduce..."
          className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--accent-primary)]">
          <Paperclip className="w-3.5 h-3.5" />
          <span>{screenshotName ? `Attached: ${screenshotName}` : 'Attach optional screenshot'}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => setScreenshotName(e.target.files?.[0]?.name ?? null)}
          />
        </label>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={includeDiagnostics}
            onChange={(e) => setIncludeDiagnostics(e.target.checked)}
            className="rounded border-[var(--border-color)]"
          />
          <span>
            Include non-sensitive diagnostics (Firmware {device.firmwareVersion}, Status {riskState})
          </span>
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] px-3 py-2 text-xs text-[var(--status-alert)]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {backendNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-3 py-2 text-xs text-[var(--status-watch)]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{backendNotice}</span>
        </div>
      )}

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
      >
        <Send className="w-3.5 h-3.5" />
        Submit Issue Report
      </button>
    </form>
  );
};
