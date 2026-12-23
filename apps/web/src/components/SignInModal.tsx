import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, LogOut, Mail, RefreshCw, X } from 'lucide-react';
import {
  AuthSession,
  isValidEmail,
  isValidOtpToken,
  requestEmailOtp,
  verifyEmailOtp,
} from '../auth/trialGate';
import { NetGitLogo } from './NetGitLogo';

interface SignInModalProps {
  open: boolean;
  reason?: string | null;
  totalLabs: number;
  session: AuthSession;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
}

const RESEND_COOLDOWN_SECONDS = 45;
const RATE_LIMIT_COOLDOWN_SECONDS = 60;

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  reason,
  totalLabs,
  session,
  onClose,
  onAuthenticated,
  onSignOut,
}) => {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState(session.email || '');
  const [otpToken, setOtpToken] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (!session.signedIn) {
      setStep('email');
      setOtpToken('');
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose, session.signedIn]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  if (!open) return null;

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (cooldown > 0) return;
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await requestEmailOtp(email);
    setBusy(false);

    if (!res.ok) {
      setError(res.error);
      if (res.rateLimited) {
        setCooldown((prev) => Math.max(prev, RATE_LIMIT_COOLDOWN_SECONDS));
      }
      return;
    }

    setStep('otp');
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidOtpToken(otpToken)) {
      setError('Enter the 6-digit verification code from your email.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await verifyEmailOtp(email, otpToken);
    setBusy(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    onAuthenticated(res.session);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] rounded-lg bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-lg overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-[var(--ng-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">
                {session.signedIn ? 'Learner Account' : 'Sign In via 6-Digit Email OTP'}
              </h2>
              <p className="text-[11px] text-[var(--ng-muted)]">
                {session.signedIn
                  ? session.email
                  : `Sandbox is free & open · Guided Labs (${totalLabs}) require Email OTP`}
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
            <div className="rounded-lg p-3 bg-[var(--ng-elevated)] border border-[var(--ng-border)] flex items-start gap-2.5 text-xs">
              <Lock className="w-4 h-4 text-[var(--ng-accent)] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-[var(--ng-text)]">{reason}</div>
                <div className="text-[11px] text-[var(--ng-muted)]">
                  Enter your email to receive a 6-digit one-time verification code. No password required.
                </div>
              </div>
            </div>
          )}

          {session.signedIn ? (
            <div className="space-y-4">
              <div className="rounded-lg p-4 bg-[var(--ng-bg)] border border-[#10B981]/40 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Signed in as {session.email}</span>
                </div>
                <p className="text-[11px] text-[var(--ng-muted)]">
                  All {totalLabs} guided labs, 90-Day Study Plan, and AI Tutor features are unlocked.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[var(--ng-border)] bg-[var(--ng-bg)] hover:border-[#EF4444]/60 text-xs font-medium text-[var(--ng-text)] hover:text-[#DC2626] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : step === 'email' ? (
            <form onSubmit={(e) => void handleRequestOtp(e)} className="space-y-3.5">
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
                    className="w-full pl-9 pr-3 py-2 rounded-md bg-[var(--ng-input-bg)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs text-[var(--ng-text)] placeholder:text-[var(--ng-muted)]/60"
                  />
                </div>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-md px-3 py-2 border border-[#EF4444]/35 bg-[#EF4444]/10 text-xs text-[#DC2626]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || cooldown > 0}
                className="w-full px-4 py-2 rounded-md bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {busy
                  ? 'Sending 6-Digit Code...'
                  : cooldown > 0
                    ? `Please wait ${cooldown}s`
                    : 'Send 6-Digit Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ng-muted)]">
                  Code sent to <strong className="text-[var(--ng-text)]">{email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setOtpToken('');
                    setError(null);
                  }}
                  className="text-[var(--ng-accent)] hover:underline font-medium"
                >
                  Change email
                </button>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-[var(--ng-text)]">
                  6-Digit Verification Code
                </span>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[var(--ng-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpToken}
                    onChange={(e) => {
                      setOtpToken(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (error) setError(null);
                    }}
                    placeholder="••••••"
                    autoFocus
                    className="w-full pl-9 pr-3 py-2 rounded-md bg-[var(--ng-input-bg)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-sm font-mono tracking-[0.25em] text-[var(--ng-text)] placeholder:text-[var(--ng-muted)]/60"
                  />
                </div>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-md px-3 py-2 border border-[#EF4444]/35 bg-[#EF4444]/10 text-xs text-[#DC2626]"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy || otpToken.length !== 6}
                  className="flex-1 px-4 py-2 rounded-md bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {busy ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <button
                  type="button"
                  disabled={busy || cooldown > 0}
                  onClick={() => void handleRequestOtp()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:bg-[var(--ng-soft-hover)] text-xs font-medium text-[var(--ng-text)] disabled:opacity-50 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{cooldown > 0 ? `${cooldown}s` : 'Resend'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
