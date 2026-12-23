import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  BookOpen,
  Boxes,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  Home,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';
import { LabDefinition, XpProgressSummary } from '@netgit/engine';
import { AuthSession, TrialStatus } from '../auth/trialGate';

export type WorkspaceSection = 'home' | 'learn' | 'lab' | 'track' | 'sandbox';
export type ThemeMode = 'dark' | 'light';

interface HeaderBarProps {
  workspaceSection: WorkspaceSection;
  activeLab: LabDefinition;
  activeModule: number;
  totalLabs: number;
  xpSummary: XpProgressSummary;
  sandboxMode: boolean;
  briefActive: boolean;
  simMode: 'realtime' | 'simulation';
  session: AuthSession;
  trialStatus: TrialStatus;
  theme: ThemeMode;
  onGoHome: () => void;
  onToggleCurriculum: () => void;
  onSelectCenterTab: (mode: 'brief' | 'workspace') => void;
  onSectionChange: (section: WorkspaceSection) => void;
  onToggleSimMode: () => void;
  onCheckLab: () => void;
  onAskAi: () => void;
  onResetLab: () => void;
  onInjectFault: () => void;
  onToggleTheme: () => void;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  onOpenDesktop: () => void;
  onOpenSettings: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  workspaceSection,
  activeLab,
  activeModule,
  totalLabs,
  xpSummary,
  sandboxMode,
  briefActive,
  simMode,
  session,
  trialStatus,
  theme,
  onGoHome,
  onToggleCurriculum,
  onSelectCenterTab,
  onSectionChange,
  onToggleSimMode,
  onCheckLab,
  onAskAi,
  onResetLab,
  onInjectFault,
  onToggleTheme,
  onOpenSignIn,
  onSignOut,
  onOpenDesktop,
  onOpenSettings,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const isHome = workspaceSection === 'home' && !sandboxMode;
  const inLabOrLearn = !isHome && (workspaceSection === 'lab' || workspaceSection === 'learn') && !sandboxMode;

  return (
    <header className="h-12 shrink-0 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] px-4 flex items-center justify-between gap-3 z-20">
      {/* Left: Logo (back to Home) + Active Title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          title={isHome ? 'NetGit Academy Home' : 'Return to Home'}
          className="inline-flex items-center gap-2 h-8 pr-1.5 rounded-md hover:bg-[var(--ng-soft-hover)] transition-colors shrink-0"
        >
          <NetGitLogo className="w-6 h-6 shrink-0" />
          <span className="font-semibold tracking-tight text-sm text-[var(--ng-text)] whitespace-nowrap">
            {isHome ? 'NetGit Academy' : 'NetGit'}
          </span>
        </button>

        {!isHome && (
          <>
            <span className="text-[var(--ng-border)] select-none shrink-0">/</span>

            {sandboxMode || workspaceSection === 'sandbox' ? (
              <span className="text-xs font-medium text-[var(--ng-text)] truncate whitespace-nowrap">
                Sandbox
              </span>
            ) : workspaceSection === 'track' ? (
              <span className="text-xs font-medium text-[var(--ng-text)] truncate whitespace-nowrap">
                90-Day Study Plan
              </span>
            ) : workspaceSection === 'learn' ? (
              <button
                type="button"
                onClick={onToggleCurriculum}
                className="inline-flex items-center gap-1.5 h-8 px-2 rounded-md text-xs font-medium text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] min-w-0 max-w-[260px] transition-colors"
                title="Browse Modules & Labs"
              >
                <span className="font-mono text-[var(--ng-muted)] shrink-0">M{activeModule}</span>
                <span className="truncate">{activeLab.moduleTitle ?? `Module ${activeModule}`}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)] shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCurriculum}
                className="inline-flex items-center gap-1.5 h-8 px-2 rounded-md text-xs font-medium text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] min-w-0 max-w-[280px] transition-colors"
                title={`Switch Lab (${totalLabs} Labs)`}
              >
                <span className="font-mono text-[var(--ng-muted)] shrink-0">
                  Lab {activeLab.order}
                </span>
                <span className="truncate">{activeLab.title}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)] shrink-0" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Center: Simple Segmented Switch Only When Relevant (Brief | Workspace) */}
      {inLabOrLearn && (
        <div
          role="tablist"
          aria-label="Workspace Focus"
          className="inline-flex items-center h-8 rounded-md border border-[var(--ng-border)] bg-[var(--ng-elevated)] p-0.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceSection === 'learn' || briefActive}
            onClick={() => onSelectCenterTab('brief')}
            className={`px-3 h-7 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              workspaceSection === 'learn' || briefActive
                ? 'bg-[var(--ng-surface)] text-[var(--ng-text)] shadow-sm'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            Brief
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceSection === 'lab' && !briefActive}
            onClick={() => onSelectCenterTab('workspace')}
            className={`px-3 h-7 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              workspaceSection === 'lab' && !briefActive
                ? 'bg-[var(--ng-surface)] text-[var(--ng-text)] shadow-sm'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            Workspace
          </button>
        </div>
      )}

      {/* Right: Check (Lab only), Ask AI, Single Account / Menu Dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        {!sandboxMode && workspaceSection === 'lab' && (
          <button
            type="button"
            onClick={onCheckLab}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Check</span>
          </button>
        )}

        {!isHome && (
          <button
            type="button"
            onClick={onAskAi}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:bg-[var(--ng-soft-hover)] text-[var(--ng-text)] transition-colors whitespace-nowrap"
          >
            <Bot className="w-4 h-4 text-[var(--ng-muted)] shrink-0" strokeWidth={1.75} />
            <span>Ask AI</span>
          </button>
        )}

        {/* Single Account / Menu Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:bg-[var(--ng-soft-hover)] text-[var(--ng-text)] transition-colors whitespace-nowrap"
          >
            <User className="w-4 h-4 text-[var(--ng-muted)] shrink-0" strokeWidth={1.75} />
            <span>{session.signedIn ? session.displayName : 'Account'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)] shrink-0" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] shadow-lg py-1.5 z-50 text-xs"
            >
              {/* Auth Section */}
              <div className="px-3 py-2 border-b border-[var(--ng-border)] space-y-0.5">
                <div className="font-medium text-[var(--ng-text)] truncate">
                  {session.signedIn ? session.email : 'Guest Mode'}
                </div>
                <div className="text-[11px] text-[var(--ng-muted)]">
                  {session.signedIn ? `Signed in · ${totalLabs} Labs unlocked` : trialStatus.label}
                </div>
                <div className="text-[11px] font-mono text-[var(--ng-accent)] pt-0.5">
                  Lv.{xpSummary.level} {xpSummary.rank} &middot; {xpSummary.totalXp} XP
                </div>
              </div>

              {session.signedIn ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSignOut();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
                >
                  <LogOut className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenSignIn();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
                >
                  <LogIn className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                  <span>Sign In with Email</span>
                </button>
              )}

              {/* Navigation Section */}
              <div className="my-1 border-t border-[var(--ng-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onGoHome();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Home className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Home</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSectionChange('lab');
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Cpu className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Guided Labs</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSectionChange('sandbox');
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Boxes className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Sandbox</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSectionChange('track');
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Calendar className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>90-Day Study Plan</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSectionChange('learn');
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <BookOpen className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Module Theory</span>
              </button>

              {/* Workspace Lab Tools inside Menu */}
              {(workspaceSection === 'lab' || sandboxMode) && (
                <>
                  <div className="my-1 border-t border-[var(--ng-border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleSimMode();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 flex items-center justify-between text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                      <span>Packet Simulation</span>
                    </span>
                    <span className="text-[11px] font-mono text-[var(--ng-muted)]">
                      {simMode === 'simulation' ? 'On' : 'Off'}
                    </span>
                  </button>
                  {!sandboxMode && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onInjectFault();
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
                    >
                      <Zap className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                      <span>Inject Fault</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onResetLab();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
                  >
                    <RotateCcw className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                    <span>{sandboxMode ? 'Reset Sandbox' : 'Reset Lab'}</span>
                  </button>
                </>
              )}

              {/* Preferences & App */}
              <div className="my-1 border-t border-[var(--ng-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleTheme();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center justify-between text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <span className="inline-flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                  ) : (
                    <Moon className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                  )}
                  <span>Theme</span>
                </span>
                <span className="text-[11px] font-mono text-[var(--ng-muted)]">
                  {theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenDesktop();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Download className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Download Desktop</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenSettings();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2 text-left text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <Settings className="w-4 h-4 text-[var(--ng-muted)]" strokeWidth={1.75} />
                <span>Settings</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
