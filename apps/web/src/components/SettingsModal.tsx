import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Boxes,
  CheckCircle2,
  Cloud,
  Compass,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  Monitor,
  RotateCcw,
  Settings,
  ShieldCheck,
  Terminal,
  Unlock,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { LabDefinition } from '@netgit/engine';
import { AuthSession, TrialStatus } from '../auth/trialGate';

export type SettingsSectionFocus = 'all' | 'desktop';

interface SettingsModalProps {
  open: boolean;
  initialFocus?: SettingsSectionFocus;
  onClose: () => void;
  session: AuthSession;
  trialStatus: TrialStatus;
  onOpenSignIn: () => void;
  onSyncNow: () => Promise<{ ok: boolean; mode: 'cloud' | 'local'; message: string }>;
  unlockAllReviewMode: boolean;
  onToggleReviewMode: (enabled: boolean) => void;
  muteFeedbackToasts: boolean;
  onToggleMuteFeedback: (muted: boolean) => void;
  offlinePackMode: boolean;
  onToggleOfflinePackMode: (enabled: boolean) => void;
  sandboxMode: boolean;
  onToggleSandbox: () => void;
  onResetLab: () => void;
  onInjectFault: () => void;
  onOpenTour: () => void;
  completedCount: number;
  totalLabs: number;
  simMode: 'realtime' | 'simulation';
  nextUnlockedLab?: LabDefinition;
  onJumpToNextUnlocked: () => void;
  onExportProgress: () => void;
  onImportProgress: (jsonText: string) => { ok: boolean; message: string };
  onExportOfflinePack: () => Promise<string>;
  onImportOfflinePack: (jsonText: string) => { ok: boolean; message: string };
  onResetAllProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialFocus = 'all',
  onClose,
  session,
  trialStatus,
  onOpenSignIn,
  onSyncNow,
  unlockAllReviewMode,
  onToggleReviewMode,
  muteFeedbackToasts,
  onToggleMuteFeedback,
  offlinePackMode,
  onToggleOfflinePackMode,
  sandboxMode,
  onToggleSandbox,
  onResetLab,
  onInjectFault,
  onOpenTour,
  completedCount,
  totalLabs,
  simMode,
  nextUnlockedLab,
  onJumpToNextUnlocked,
  onExportProgress,
  onImportProgress,
  onExportOfflinePack,
  onImportOfflinePack,
  onResetAllProgress,
}) => {
  const progressFileRef = useRef<HTMLInputElement>(null);
  const packFileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [packSha, setPackSha] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isDesktop =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __NETGIT_DESKTOP__?: unknown }).__NETGIT_DESKTOP__);

  const handleProgressUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportProgress(typeof reader.result === 'string' ? reader.result : '');
      setNotice({ ok: res.ok, text: res.message });
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const handlePackUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportOfflinePack(typeof reader.result === 'string' ? reader.result : '');
      setNotice({ ok: res.ok, text: res.message });
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const handleExportPackClick = async () => {
    const sha = await onExportOfflinePack();
    setPackSha(sha);
    setNotice({
      ok: true,
      text: `Offline Lab Pack (${totalLabs} labs) exported cleanly.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-lg bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-lg overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[var(--ng-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[var(--ng-accent)]" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">
                {initialFocus === 'desktop'
                  ? 'Desktop App & Offline Lab Pack'
                  : 'Settings, Diagnostics & Desktop Downloads'}
              </h2>
              <p className="text-[11px] text-[var(--ng-text-muted)]">
                Lab reset, engine diagnostics, progression, JSON export/import, and offline desktop builds ({completedCount}/{totalLabs} solved)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
          {/* Desktop / Offline Pack prioritized first when opened from Top Bar Desktop button */}
          <div
            className={`rounded-lg p-4 bg-[var(--ng-surface-elevated)] border space-y-3 ${
              initialFocus === 'desktop' ? 'border-[var(--ng-accent)]' : 'border-[var(--ng-border)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                  <HardDrive className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Downloadable Desktop App &amp; Offline Lab Pack</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                    {isDesktop ? 'Desktop Native' : `${totalLabs} Bundled`}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ng-text-muted)] leading-relaxed">
                  Installers attached to GitHub Releases run this exact NetGit Academy interface offline on Windows (<code>.exe</code>) and Linux (<code>.AppImage</code>). Links open{' '}
                  <code className="font-mono">/releases/latest</code> — if no release tag has been published yet, push a version tag (<code>git tag v5.3.0 &amp;&amp; git push origin v5.3.0</code>) or browse{' '}
                  <a
                    href="https://github.com/siyaskc/NetGit-Academy/releases"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ng-accent)] hover:underline"
                  >
                    all releases
                  </a>
                  .
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={offlinePackMode}
                onClick={() => onToggleOfflinePackMode(!offlinePackMode)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors shrink-0 ${
                  offlinePackMode
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {offlinePackMode ? 'Offline Active' : 'Standard'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="https://github.com/siyaskc/NetGit-Academy/releases/latest"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Windows Release (.exe)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://github.com/siyaskc/NetGit-Academy/releases/latest"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[#10B981] text-[var(--ng-text)] transition-colors"
              >
                <Terminal className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Linux Release (.AppImage)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportPackClick}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
              >
                <Download className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>Export Offline Pack (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => packFileRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[#10B981] text-[var(--ng-text)]"
              >
                <Upload className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Load Offline Pack (.json)</span>
              </button>
              <input
                ref={packFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handlePackUpload}
                className="hidden"
              />
            </div>

            {packSha && (
              <div className="px-2.5 py-1.5 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)] font-mono text-[10px] text-[#10B981] break-all">
                <ShieldCheck className="w-3 h-3 inline mr-1" />
                SHA-256: {packSha}
              </div>
            )}

            <div className="rounded p-2.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] font-mono text-[10px] text-[var(--ng-text-muted)] space-y-1">
              <div className="flex items-center gap-1 text-[var(--ng-text)] font-sans text-[11px] font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
                <span>SHA-256 Verification Commands</span>
              </div>
              <div>Windows: Get-FileHash NetGit-Academy-Setup-x64.exe -Algorithm SHA256</div>
              <div>Linux: sha256sum -c desktop/SHA256SUMS.txt</div>
            </div>
          </div>

          {/* 2. Diagnostics & Lab Reset Controls */}
          <div className="rounded-lg p-4 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                <Activity className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Lab Controls &amp; Engine Diagnostics</span>
              </span>
              <span className="text-[10px] font-mono text-[#10B981]">Engine Healthy</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono">
              <div className="p-2 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)]">
                <div className="text-[var(--ng-text-muted)]">CATALOG</div>
                <div className="text-[var(--ng-text)] mt-0.5">{totalLabs} Labs Ready</div>
              </div>
              <div className="p-2 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)]">
                <div className="text-[var(--ng-text-muted)]">AUTH GATE</div>
                <div className="text-[var(--ng-text)] mt-0.5">
                  {session.signedIn ? 'EMAIL OTP' : 'SANDBOX FREE'}
                </div>
              </div>
              <div className="p-2 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)]">
                <div className="text-[var(--ng-text-muted)]">SIMULATOR</div>
                <div className="text-[var(--ng-text)] mt-0.5">{simMode.toUpperCase()}</div>
              </div>
              <div className="p-2 rounded bg-[var(--ng-surface)] border border-[var(--ng-border)]">
                <div className="text-[var(--ng-text-muted)]">RUNTIME</div>
                <div className="text-[var(--ng-text)] mt-0.5">{isDesktop ? 'ELECTRON' : 'BROWSER SPA'}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetLab();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
                <span>Reset Active Lab</span>
              </button>

              {!sandboxMode && (
                <button
                  type="button"
                  onClick={() => {
                    onInjectFault();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[#F59E0B]/30 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 text-[#F59E0B]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Inject Fault</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onToggleSandbox();
                  onClose();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  sandboxMode
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]'
                }`}
              >
                <Boxes className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>{sandboxMode ? 'Exit Sandbox Rack' : 'Sandbox Rack'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTour();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
              >
                <Compass className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>Quick Tour</span>
              </button>
            </div>
          </div>

          {/* 3. Progressive Locking / Review Mode */}
          <div className="rounded-lg p-4 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
                  {unlockAllReviewMode ? (
                    <Unlock className="w-3.5 h-3.5 text-[#10B981]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                  )}
                  <span>Unlock All (Review Mode)</span>
                </div>
                <p className="text-[11px] text-[var(--ng-text-muted)] leading-relaxed">
                  Sequential locking requires passing Lab N-1 before Lab N. Sign in ({trialStatus.label}) to unlock all {totalLabs} labs, then toggle Review Mode to jump freely.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={unlockAllReviewMode}
                onClick={() => onToggleReviewMode(!unlockAllReviewMode)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors shrink-0 ${
                  unlockAllReviewMode
                    ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {unlockAllReviewMode ? 'Review Unlocked' : 'Sequential Lock'}
              </button>
            </div>

            {!unlockAllReviewMode && nextUnlockedLab && (
              <div className="pt-2 border-t border-[var(--ng-border)] flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--ng-text-muted)] truncate">
                  Active frontier:{' '}
                  <span className="text-[var(--ng-text)] font-mono">
                    Lab {String(nextUnlockedLab.order).padStart(3, '0')}
                  </span>{' '}
                  · {nextUnlockedLab.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onJumpToNextUnlocked();
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white shrink-0"
                >
                  Open Frontier
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-[var(--ng-border)] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--ng-text)]">
                  Mute Gotcha &amp; Congrats Popups
                </div>
                <div className="text-[11px] text-[var(--ng-text-muted)]">
                  Suppress level-up congrats and mistake callout toasts during practice.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={muteFeedbackToasts}
                onClick={() => onToggleMuteFeedback(!muteFeedbackToasts)}
                className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors shrink-0 ${
                  muteFeedbackToasts
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-accent)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {muteFeedbackToasts ? 'Muted' : 'Active'}
              </button>
            </div>
          </div>

          {/* 4. Local Progress Backup (JSON) & Account Sync */}
          <div className="rounded-lg p-4 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ng-text)]">
                Progress Export / Import (JSON) &amp; Sync
              </span>
              <button
                type="button"
                onClick={async () => {
                  if (!session.signedIn) {
                    onClose();
                    onOpenSignIn();
                    return;
                  }
                  const res = await onSyncNow();
                  setNotice({ ok: res.ok, text: res.message });
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--ng-accent)] hover:underline"
              >
                <Cloud className="w-3 h-3" />
                <span>{session.signedIn ? 'Sync Profile' : 'Sign In for Sync'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportProgress}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
              >
                <Download className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                <span>Export Progress JSON</span>
              </button>
              <button
                type="button"
                onClick={() => progressFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[#10B981] text-[var(--ng-text)]"
              >
                <Upload className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Import Progress JSON</span>
              </button>
              <input
                ref={progressFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleProgressUpload}
                className="hidden"
              />

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-[#EF4444]/30 text-[#EF4444] hover:bg-[#EF4444]/10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Progress</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetAllProgress();
                    setConfirmReset(false);
                    setNotice({ ok: true, text: 'All lab progress cleared to Lab 001.' });
                  }}
                  className="ml-auto px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#EF4444] text-white"
                >
                  Confirm Wipe
                </button>
              )}
            </div>
          </div>

          {notice && (
            <div
              className={`px-3 py-2 rounded-lg text-xs border flex items-center gap-2 ${
                notice.ok
                  ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#10B981]'
                  : 'bg-[#EF4444]/10 border-[#EF4444]/35 text-[#EF4444]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{notice.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
