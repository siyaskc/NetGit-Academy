import React, { useEffect } from 'react';
import { ArrowRight, CheckCircle2, X, XCircle, Zap } from 'lucide-react';
import { GradeReport, LabFault } from '@netgit/engine';

interface GradingModalProps {
  report: GradeReport | null;
  activeFault: LabFault | null;
  labTitle: string;
  onClose: () => void;
  onNextLab?: () => void;
  hasNextLab: boolean;
}

export const GradingModal: React.FC<GradingModalProps> = ({
  report,
  activeFault,
  labTitle,
  onClose,
  onNextLab,
  hasNextLab,
}) => {
  useEffect(() => {
    if (!report) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [report, onClose]);

  if (!report) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 border-b border-[var(--ng-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {report.passed ? (
              <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
            ) : (
              <XCircle className="w-5 h-5 text-[#EF4444]" />
            )}
            <div>
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">
                {report.passed ? 'Verification Passed' : 'Verification Incomplete'} — {labTitle}
              </h2>
              <p className="text-xs text-[var(--ng-text-muted)]">
                {report.score} of {report.total} checks passed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
            aria-label="Close verification breakdown"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-3">
          {report.passed && activeFault && (
            <div className="rounded-lg p-3.5 bg-[#10B981]/10 border border-[#10B981]/30 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                <Zap className="w-3.5 h-3.5" />
                <span>Root Cause: {activeFault.title}</span>
              </div>
              <p className="text-xs text-[var(--ng-text)] leading-relaxed">{activeFault.rootCause}</p>
            </div>
          )}

          <div className="space-y-2">
            {report.results.map((r) => (
              <div
                key={r.id}
                className={`rounded-lg p-3 border text-xs flex items-start gap-2.5 ${
                  r.passed
                    ? 'bg-[#10B981]/[0.08] border-[#10B981]/25'
                    : 'bg-[#EF4444]/[0.08] border-[#EF4444]/25'
                }`}
              >
                {r.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ng-text)]">{r.label}</div>
                  <div className="text-[var(--ng-text-muted)] mt-0.5 font-mono text-[11px] break-words">
                    {r.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] text-[var(--ng-text)] hover:bg-[var(--ng-surface)]"
          >
            {report.passed ? 'Close' : 'Return to Lab'}
          </button>
          {report.passed && hasNextLab && onNextLab && (
            <button
              type="button"
              onClick={onNextLab}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
            >
              <span>Next Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
