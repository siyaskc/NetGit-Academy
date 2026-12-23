import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, LogOut, Mail, X } from 'lucide-react';
import {
  AuthSession,
  FREE_TRIAL_LAB_LIMIT,
  TrialStatus,
  isValidEmail,
} from '../auth/trialGate';
import { NetGitLogo } from './NetGitLogo';

interface SignInModalProps {
  open: boolean;
  reason?: string | null;
  session: AuthSession;
  trialStatus: TrialStatus;
  onClose: () => void;
  onContinueWithEmail: (email: string) => void;
  onSignOut: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  reason,
  session,
  trialStatus,
  onClose,
  onContinueWithEmail,
  onSignOut,
}) => {
  const [email, setEmail] = useState(session.email || '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    onContinueWithEmail(email.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] rounded-xl bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-[var(--ng-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">
                {session.signedIn ? 'Learner Account' : 'Sign In'}
              </h2>
              <p className="text-[11px] text-[var(--ng-muted)]">
                {session.signedIn
                  ? session.email
                  : `${trialStatus.label} · Labs 1–${FREE_TRIAL_LAB_LIMIT} open without sign-in`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          {reason && !session.signedIn && (
            <div className="rounded-lg p-3 bg-[var(--ng-elevated)] border border-[var(--ng-accent)]/40 flex items-start gap-2.5 text-xs">
              <Lock className="w-4 h-4 text-[var(--ng-accent)] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-[var(--ng-text)]">{reason}</div>
                <div className="text-[11px] text-[var(--ng-muted)]">
                  Enter your email to unlock Labs 5–150, full AI Voice Mentor coaching, and saved progress.
                </div>
              </div>
            </div>
          )}

          {session.signedIn ? (
            <div className="space-y-4">
              <div className="rounded-lg p-4 bg-[var(--ng-bg)] border border-[#10B981]/40 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Signed in as {session.email}</span>
                </div>
                <p className="text-[11px] text-[var(--ng-muted)]">
                  All 150 labs, 90-Day Sprint Track, and full AI Voice Mentor coaching are unlocked.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--ng-border)] bg-[var(--ng-bg)] hover:border-[#EF4444]/60 text-xs font-medium text-[var(--ng-text)] hover:text-[#EF4444] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-[var(--ng-text)]">
                  Email address
                </span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--ng-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@domain.com"
                    autoFocus
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--ng-input-bg)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs text-[var(--ng-text)] placeholder:text-[var(--ng-muted)]/60"
                  />
                </div>
              </label>

              {error && <div className="text-[11px] text-[#EF4444]">{error}</div>}

              <button
                type="submit"
                className="w-full px-4 py-2 rounded-lg bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-semibold transition-colors"
              >
                Continue with Email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
