import React, { useEffect, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { ArrowLeft, Download, Loader2, Printer, Share2 } from 'lucide-react';
import { buildReportFilename, type AggregatedReport } from './reportService';
import { ClinicalPdfDocument } from './ClinicalPdfDocument';

interface ReportPreviewProps {
  report: AggregatedReport;
  onBack: () => void;
}

export const ReportPreview: React.FC<ReportPreviewProps> = ({ report, onBack }) => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(true);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  const filename = buildReportFilename(report.periodType, report.startDate, report.endDate);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setGenerating(true);

    pdf(<ClinicalPdfDocument report={report} />)
      .toBlob()
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfBlob(blob);
        setPdfUrl(objectUrl);
        setGenerating(false);
      })
      .catch(() => {
        if (!active) return;
        setGenerating(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [report]);

  const handleDownload = () => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = filename;
    a.click();
  };

  const handlePrintPdf = () => {
    if (!pdfUrl) return;
    const win = window.open(pdfUrl, '_blank', 'noopener,noreferrer');
    if (win) {
      win.addEventListener('load', () => {
        win.print();
      });
    }
  };

  const handleShare = async () => {
    if (navigator.share && pdfBlob) {
      try {
        const file = new File([pdfBlob], filename, { type: 'application/pdf' });
        await navigator.share({
          title: filename,
          text: `BREATH Respiratory Monitoring Report (${report.startDate} to ${report.endDate})`,
          files: [file],
        });
        return;
      } catch {
        // User cancelled or file sharing unsupported
      }
    }
    setShareNotice(
      `Native PDF file sharing is unavailable in this browser. Use "Download PDF" (${filename}) and share the file manually.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Edit Configuration
          </button>
          <span className="text-xs font-mono text-[var(--text-secondary)] hidden sm:inline">
            {filename}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!pdfUrl}
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print PDF
          </button>

          <button
            type="button"
            disabled={!pdfUrl}
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>

          <button
            type="button"
            disabled={!pdfBlob}
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-50"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share PDF
          </button>
        </div>
      </div>

      {shareNotice && (
        <div className="rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-4 py-2.5 text-xs text-[var(--status-watch)]">
          {shareNotice}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden">
        {generating || !pdfUrl ? (
          <div className="h-[75vh] flex flex-col items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
            <span>Generating clinical A4 PDF document...</span>
          </div>
        ) : (
          <iframe
            title="BREATH Clinical PDF Preview"
            src={pdfUrl}
            className="w-full h-[78vh] border-0 bg-white"
          />
        )}
      </div>
    </div>
  );
};
