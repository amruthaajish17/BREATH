import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, LifeBuoy } from 'lucide-react';
import { HELP_ARTICLES } from './supportData';
import { SupportSearch } from './SupportSearch';
import { HelpArticle } from './HelpArticle';

export const TroubleshootingGuide: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_ARTICLES;
    return HELP_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  const activeArticle = HELP_ARTICLES.find((a) => a.id === selectedId) ?? null;

  if (activeArticle) {
    return (
      <HelpArticle
        article={activeArticle}
        onBack={() => setSelectedId(null)}
        onSelectArticle={(id) => setSelectedId(id)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">Guides & Support</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Search setup guides, troubleshooting tables, FAQs, or report an issue.
            </p>
          </div>
        </div>

        <SupportSearch query={query} onChange={setQuery} resultCount={filtered.length} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((article) => (
          <button
            key={article.id}
            type="button"
            onClick={() => setSelectedId(article.id)}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 text-left hover:border-[var(--accent-primary)] transition-colors"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  {article.category}
                </span>
                <BookOpen className="w-4 h-4 text-[var(--text-muted)]" />
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{article.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {article.description}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--border-color)] flex items-center justify-between text-xs font-semibold text-[var(--accent-primary)]">
              <span>Open guide</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
