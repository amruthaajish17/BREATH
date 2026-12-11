import React from 'react';
import { Search, X } from 'lucide-react';

interface SupportSearchProps {
  query: string;
  onChange: (value: string) => void;
  resultCount: number;
}

export const SupportSearch: React.FC<SupportSearchProps> = ({
  query,
  onChange,
  resultCount,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search guides, Wi-Fi, pairing, alerts, baselines..."
          aria-label="Search support articles"
          className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] pl-10 pr-9 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {query && (
        <p className="text-xs text-[var(--text-secondary)]">
          Showing {resultCount} {resultCount === 1 ? 'article' : 'articles'} matching “{query}”
        </p>
      )}
    </div>
  );
};
