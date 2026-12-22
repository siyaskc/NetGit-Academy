import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AuthSession,
  FREE_TRIAL_LAB_LIMIT,
  TrialStatus,
  buildCloudRedirectUrl,
  getCloudAuthConfig,
} from '../auth/trialGate';
import { NetGitLogo } from './NetGitLogo';

interface SignInModalProps {
  open: boolean;
  reason?: string | null;
  session: AuthSession;
  trialStatus: TrialStatus;
  onClose: () => void;
  onSignInDemo: (name: string, email?: string, provider?: 'demo' | 'local') => void;
  onSignOut: () => void;
  onSyncNow: () => Promise<{ ok: boolean; mode: 'cloud' | 'local'; message: string }>;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  reason,
  session,
  trialStatus,
  onClose,
  onSignInDemo,
  onSignOut,
  onSyncNow,
}) => {
  const [name, setName] = useState('NetGit Learner');
  const [email, setEmail] = useState('');
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  if (!open) return null;

  const cloudCfg = getCloudAuthConfig();

  const handleLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSignInDemo(name, email || undefined, 'local');
    onClose();
  };

  const handleCloudClick = (provider: 'supabase' | 'oauth') => {
    const url = buildCloudRedirectUrl(provider);
    if (url && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#14141B] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F5]">
                {session.signedIn ? 'Learner Account & Cloud Sync' : 'Sign In to NetGit Academy'}
              </h2>
              <p className="text-[11px] text-[#A1A1AA]">
                {session.signedIn
                  ? `${session.displayName} (${session.provider})`
                  : `Guest Trial includes Labs 1–${FREE_TRIAL_LAB_LIMIT} · ${trialStatus.label}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {reason && !session.signedIn && (
            <div className="rounded-lg p-3 bg-[#7C3AED]/12 border border-[#8B5CF6]/40 flex items-start gap-2.5 text-xs">
              <Lock className="w-4 h-4 text-[#8B5CF6] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-[#F4F4F5]">{reason}</div>
                <div className="text-[11px] text-[#A1A1AA]">
                  Guest trial allows Labs 1–{FREE_TRIAL_LAB_LIMIT}. Sign in below (zero password demo or local profile) to unlock all 150 labs, the 90-Day Track, full AI Voice Mentor, and profile sync.
                </div>
              </div>
            </div>
          )}

          {session.signedIn ? (
            <div className="space-y-4">
              <div className="rounded-lg p-4 bg-[#0E0E12] border border-[#10B981]/35 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                    <UserCheck className="w-4 h-4" />
                    <span>Signed In: {session.displayName}</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">
                    Full Access Unlocked
                  </span>
                </div>
                {session.email && (
                  <div className="text-[11px] font-mono text-[#A1A1AA]">{session.email}</div>
                )}
                <p className="text-[11px] text-[#A1A1AA]">
                  Labs 5–150, full 3-step Voice Mentor coaching, and 90-Day Guided Track checkpoints are active.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await onSyncNow();
                    setSyncFeedback(res.message);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-semibold"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Sync Progress Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.04] hover:bg-[#EF4444]/15 border border-white/[0.1] hover:border-[#EF4444]/40 text-xs font-medium text-[#A1A1AA] hover:text-[#EF4444]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Return to Guest Trial</span>
                </button>
              </div>

              {syncFeedback && (
                <div className="rounded-lg p-2.5 bg-[#10B981]/10 border border-[#10B981]/30 text-[11px] text-[#10B981] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{syncFeedback}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* 1-Click Demo Sign In */}
              <div className="rounded-lg p-4 bg-[#0E0E12] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                    <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
                    <span>Instant Demo Account</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#10B981]">Offline Ready</span>
                </div>
                <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                  Unlocks Labs 5–150, 90-Day Sprint Roadmap, and full 3-step AI Voice Mentor coaching locally with zero backend signup friction.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSignInDemo('Guest Pro (Demo)', undefined, 'demo');
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Continue with Free Demo Account</span>
                </button>
              </div>

              {/* Local Learner Account Form */}
              <form
                onSubmit={handleLocalSubmit}
                className="rounded-lg p-4 bg-[#0E0E12] border border-white/[0.08] space-y-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                  <KeyRound className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Create Local Learner Profile</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="block text-[10px] text-[#A1A1AA]">Display Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Alex Rivera"
                      className="w-full px-2.5 py-1.5 rounded bg-[#14141B] border border-white/[0.1] focus:border-[#8B5CF6] focus:outline-none text-xs text-[#F4F4F5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[10px] text-[#A1A1AA]">Email (optional)</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="learner@example.com"
                      className="w-full px-2.5 py-1.5 rounded bg-[#14141B] border border-white/[0.1] focus:border-[#8B5CF6] focus:outline-none text-xs text-[#F4F4F5]"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full px-3 py-1.5 rounded-md border border-white/[0.12] bg-white/[0.04] hover:border-[#8B5CF6] text-xs font-medium text-[#F4F4F5] transition-colors"
                >
                  Sign In with Local Profile
                </button>
              </form>

              {/* Optional Cloud Auth Env Hooks (Supabase / Firebase / OAuth) */}
              <div className="rounded-lg p-3.5 bg-[#0E0E12]/70 border border-white/[0.06] space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#D4D4D8]">
                    <Cloud className="w-3.5 h-3.5 text-[#8B5CF6]" />
                    <span>Optional Cloud Auth Hooks (Env Vars)</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#71717A]">
                    {cloudCfg.supabaseConfigured || cloudCfg.firebaseConfigured || cloudCfg.oauthConfigured
                      ? 'Configured'
                      : 'Local Fallback'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    disabled={!cloudCfg.supabaseConfigured}
                    onClick={() => handleCloudClick('supabase')}
                    title="Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to enable"
                    className="px-2 py-1.5 rounded border border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] disabled:opacity-45 hover:text-[#F4F4F5]"
                  >
                    Supabase
                  </button>
                  <button
                    type="button"
                    disabled={!cloudCfg.firebaseConfigured}
                    onClick={() => onSignInDemo('Firebase Learner', undefined, 'local')}
                    title="Configure VITE_FIREBASE_API_KEY to enable"
                    className="px-2 py-1.5 rounded border border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] disabled:opacity-45 hover:text-[#F4F4F5]"
                  >
                    Firebase
                  </button>
                  <button
                    type="button"
                    disabled={!cloudCfg.oauthConfigured}
                    onClick={() => handleCloudClick('oauth')}
                    title="Configure VITE_OAUTH_AUTHORIZE_URL to enable"
                    className="px-2 py-1.5 rounded border border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] disabled:opacity-45 hover:text-[#F4F4F5]"
                  >
                    OAuth SSO
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
