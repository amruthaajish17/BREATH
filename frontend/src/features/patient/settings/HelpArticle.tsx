import React from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { FAQ_ITEMS, HELP_ARTICLES, type HelpArticleData } from './supportData';
import { FAQAccordion } from './FAQAccordion';
import { IssueReportForm } from './IssueReportForm';

interface HelpArticleProps {
  article: HelpArticleData;
  onBack: () => void;
  onSelectArticle: (id: string) => void;
}

export const HelpArticle: React.FC<HelpArticleProps> = ({
  article,
  onBack,
  onSelectArticle,
}) => {
  const related = HELP_ARTICLES.filter((a) => article.relatedIds.includes(a.id));

  const badgeStyle = () => {
    if (!article.statusBadge) return null;
    const tone = article.statusBadge.tone;
    if (tone === 'ok') {
      return {
        bg: 'var(--status-ok-bg)',
        fg: 'var(--status-ok)',
        border: 'var(--status-ok-border)',
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      };
    }
    if (tone === 'watch') {
      return {
        bg: 'var(--status-watch-bg)',
        fg: 'var(--status-watch)',
        border: 'var(--status-watch-border)',
        icon: <AlertTriangle className="w-3.5 h-3.5" />,
      };
    }
    if (tone === 'alert') {
      return {
        bg: 'var(--status-alert-bg)',
        fg: 'var(--status-alert)',
        border: 'var(--status-alert-border)',
        icon: <AlertTriangle className="w-3.5 h-3.5" />,
      };
    }
    return {
      bg: 'var(--bg-secondary)',
      fg: 'var(--text-secondary)',
      border: 'var(--border-color)',
      icon: <Info className="w-3.5 h-3.5" />,
    };
  };

  const badge = badgeStyle();

  return (
    <article className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 md:p-6 space-y-6">
      {/* Breadcrumb / Back */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-color)]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Guides & Support
        </button>
        <span className="text-xs text-[var(--text-muted)]">
          Support / {article.category}
        </span>
      </div>

      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">{article.title}</h2>
          {badge && article.statusBadge && (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border"
              style={{
                backgroundColor: badge.bg,
                color: badge.fg,
                borderColor: badge.border,
              }}
            >
              {badge.icon}
              {article.statusBadge.label}
            </span>
          )}
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{article.description}</p>
      </div>

      {/* Sections */}
      <div className="space-y-6">
        {article.sections.map((sec) => (
          <section key={sec.heading} className="space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{sec.heading}</h3>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {p}
              </p>
            ))}

            {sec.steps && (
              <ol className="space-y-2.5 pt-1">
                {sec.steps.map((step, idx) => (
                  <li
                    key={step.title}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5"
                  >
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">{step.title}</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {sec.table && (
              <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Symptom / State</th>
                      <th className="px-3.5 py-2.5 font-semibold">Likely Cause</th>
                      <th className="px-3.5 py-2.5 font-semibold">Recommended Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {sec.table.map((row) => (
                      <tr key={row.symptom}>
                        <td className="px-3.5 py-2.5 font-semibold text-[var(--text-primary)]">
                          {row.symptom}
                        </td>
                        <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">{row.cause}</td>
                        <td className="px-3.5 py-2.5 text-[var(--text-secondary)]">{row.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Special interactive embeds */}
      {article.id === 'faq' && <FAQAccordion items={FAQ_ITEMS} />}
      {article.id === 'report-issue' && <IssueReportForm />}

      {/* Related Articles */}
      {related.length > 0 && (
        <div className="pt-4 border-t border-[var(--border-color)] space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Related Guides
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {related.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectArticle(rel.id)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-left hover:border-[var(--accent-primary)] transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">{rel.title}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                    {rel.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
};
