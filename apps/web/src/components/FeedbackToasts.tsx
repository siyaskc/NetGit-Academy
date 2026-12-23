import React from 'react';
import { AlertTriangle, ArrowRight, Award, CheckCircle2, X } from 'lucide-react';
import { GotchaNotice } from '@netgit/engine';

export interface CongratsPayload {
  id: string;
  title: string;
  xpEarned: number;
  rank: string;
  leveledUp: boolean;
  hasNextLab: boolean;
}

interface FeedbackToastsProps {
  gotcha: GotchaNotice | null;
  congrats: CongratsPayload | null;
  onDismissGotcha: () => void;
  onDismissCongrats: () => void;
  onNextLab: () => void;
}

export const FeedbackToasts: React.FC<FeedbackToastsProps> = ({
  gotcha,
  congrats,
  onDismissGotcha,
  onDismissCongrats,
  onNextLab,
}) => {
  if (!gotcha && !congrats) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-12 right-4 z-40 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {gotcha && (
        <div
          role="status"
          className="pointer-events-auto rounded-lg border border-[var(--ng-border)] border-l-4 border-l-[#D97706] bg-[var(--ng-surface)] p-3.5 shadow-md space-y-1.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{gotcha.title}</span>
            </div>
            <button
              type="button"
              onClick={onDismissGotcha}
              aria-label="Dismiss Gotcha callout"
              className="p-0.5 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[var(--ng-muted)] leading-relaxed">{gotcha.explanation}</p>
        </div>
      )}

      {congrats && (
        <div
          role="status"
          className="pointer-events-auto rounded-lg border border-[var(--ng-border)] border-l-4 border-l-[#059669] bg-[var(--ng-surface)] p-3.5 shadow-md space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              {congrats.leveledUp ? (
                <Award className="w-4 h-4 text-[var(--ng-accent)] shrink-0" strokeWidth={1.75} />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" strokeWidth={1.75} />
              )}
              <div>
                <div className="text-xs font-semibold text-[var(--ng-text)]">
                  {congrats.leveledUp ? `Congrats! Rank Up: ${congrats.rank}` : 'Congrats! Lab Complete'}
                </div>
                <div className="text-[11px] font-mono text-[var(--ng-muted)]">
                  {congrats.title} &middot; +{congrats.xpEarned} XP
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissCongrats}
              aria-label="Dismiss Congrats toast"
              className="p-0.5 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {congrats.hasNextLab && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onNextLab}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
              >
                <span>Next Lab</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
