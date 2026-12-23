import React from 'react';
import {
  Activity,
  BookOpen,
  Boxes,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  LogOut,
  Maximize2,
  Moon,
  PanelRightOpen,
  Settings,
  Sparkles,
  Sun,
  Unlock,
  UserCheck,
  Zap,
} from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';
import { LabDefinition, LabFault } from '@netgit/engine';
import { AuthSession, TrialStatus } from '../auth/trialGate';

export type WorkspaceSection = 'learn' | 'lab' | 'track' | 'sandbox';
export type ThemeMode = 'dark' | 'light';

interface HeaderBarProps {
  curriculumOpen: boolean;
  onToggleCurriculum: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  activeLab: LabDefinition;
  activeModule: number;
  workspaceSection: WorkspaceSection;
  onSectionChange: (section: WorkspaceSection) => void;
  simMode: 'realtime' | 'simulation';
  onToggleSimMode: () => void;
  sandboxMode: boolean;
  unlockAllReviewMode: boolean;
  activeFault: LabFault | null;
  session: AuthSession;
  trialStatus: TrialStatus;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  onOpenDesktop: () => void;
  onCheckLab: () => void;
  onToggleFocusMode: () => void;
  onOpenSettings: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  curriculumOpen,
  onToggleCurriculum,
  inspectorOpen,
  onToggleInspector,
  activeLab,
  activeModule,
  workspaceSection,
  onSectionChange,
  simMode,
  onToggleSimMode,
  sandboxMode,
  unlockAllReviewMode,
  activeFault,
  session,
  trialStatus,
  theme,
  onToggleTheme,
  onOpenSignIn,
  onSignOut,
  onOpenDesktop,
  onCheckLab,
  onToggleFocusMode,
  onOpenSettings,
}) => {
  return (
    <header className="h-12 shrink-0 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] px-3 flex items-center justify-between gap-2 z-20 overflow-hidden">
      {/* Left: Brand + Slim Track / Lab Selector */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <NetGitLogo className="w-6 h-6 shrink-0" />
          <span className="hidden sm:inline font-semibold tracking-tight text-sm text-[var(--ng-text)] whitespace-nowrap">
            NetGit Academy
          </span>
        </div>

        <span className="hidden md:inline-block h-4 w-px bg-[var(--ng-border)] shrink-0" />

        <button
          type="button"
          onClick={onToggleCurriculum}
          aria-expanded={curriculumOpen}
          title="Select Track, Module, or Lab (18 Modules · 150 Labs)"
          className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs border transition-colors min-w-0 max-w-[165px] lg:max-w-[215px] 2xl:max-w-[280px] whitespace-nowrap ${
            curriculumOpen
              ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)] text-[var(--ng-text)]'
              : 'bg-[var(--ng-bg)] border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]'
          }`}
        >
          {sandboxMode ? (
            <>
              <Boxes className="w-3.5 h-3.5 text-[var(--ng-accent)] shrink-0" />
              <span className="font-medium truncate">Sandbox Rack</span>
            </>
          ) : workspaceSection === 'track' ? (
            <>
              <Calendar className="w-3.5 h-3.5 text-[var(--ng-accent)] shrink-0" />
              <span className="font-medium truncate">90-Day Guided Track</span>
            </>
          ) : workspaceSection === 'learn' ? (
            <>
              <span className="font-mono text-[11px] text-[var(--ng-accent)] shrink-0">
                M{activeModule}
              </span>
              <span className="truncate font-medium">
                {activeLab.moduleTitle ?? `Module ${activeModule}`}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-[11px] text-[var(--ng-accent)] shrink-0">
                M{activeLab.module} · {String(activeLab.order).padStart(3, '0')}
              </span>
              <span className="truncate font-medium">{activeLab.title}</span>
              {activeFault && (
                <Zap className="w-3 h-3 text-[#F59E0B] shrink-0" aria-label="Fault active" />
              )}
              {unlockAllReviewMode && (
                <Unlock className="w-3 h-3 text-[#10B981] shrink-0" aria-label="Review Mode" />
              )}
            </>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)] shrink-0" />
        </button>
      </div>

      {/* Right Controls: Mode Switch, Live Sim, Check Lab, Auth Status/Sign Out, Theme Switcher, Desktop, Focus, Settings */}
      <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
        <div
          role="tablist"
          aria-label="Workspace Mode"
          className="inline-flex items-center h-8 rounded-md border border-[var(--ng-border)] bg-[var(--ng-bg)] p-0.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!sandboxMode && workspaceSection === 'learn'}
            onClick={() => onSectionChange('learn')}
            className={`inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              !sandboxMode && workspaceSection === 'learn'
                ? 'bg-[var(--ng-accent)] text-white'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            <BookOpen className="w-3 h-3 shrink-0" />
            <span>Learn</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!sandboxMode && workspaceSection === 'lab'}
            onClick={() => onSectionChange('lab')}
            className={`inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              !sandboxMode && workspaceSection === 'lab'
                ? 'bg-[var(--ng-accent)] text-white'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            <Cpu className="w-3 h-3 shrink-0" />
            <span>Lab</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!sandboxMode && workspaceSection === 'track'}
            onClick={() => onSectionChange('track')}
            className={`inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              !sandboxMode && workspaceSection === 'track'
                ? 'bg-[var(--ng-accent)] text-white'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            <Calendar className="w-3 h-3 shrink-0" />
            <span className="hidden md:inline">90-Day</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sandboxMode || workspaceSection === 'sandbox'}
            onClick={() => onSectionChange('sandbox')}
            className={`inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              sandboxMode || workspaceSection === 'sandbox'
                ? 'bg-[var(--ng-accent)] text-white'
                : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
            title="Custom Sandbox Topology Builder"
          >
            <Boxes className="w-3 h-3 shrink-0" />
            <span>Sandbox</span>
          </button>
        </div>

        {(sandboxMode || workspaceSection === 'lab') && (
          <button
            type="button"
            onClick={onToggleSimMode}
            title="Toggle Live Simulation (Hop-by-Hop Packet Trace)"
            className={`inline-flex items-center gap-1 h-8 px-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              simMode === 'simulation'
                ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">Live Sim</span>
          </button>
        )}

        {!sandboxMode && workspaceSection === 'lab' && (
          <button
            type="button"
            onClick={onCheckLab}
            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Check Lab</span>
          </button>
        )}

        {/* Auth Status & Email Sign-In / Sign-Out */}
        {session.signedIn ? (
          <div className="inline-flex items-center h-8 rounded-md border border-[#10B981]/40 bg-[#10B981]/10 overflow-hidden shrink-0">
            <button
              type="button"
              onClick={onOpenSignIn}
              title={`Signed in as ${session.email}`}
              className="inline-flex items-center gap-1 h-full px-2 text-xs font-medium text-[#10B981] whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline max-w-[96px] truncate">{session.displayName}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className="inline-flex items-center gap-1 h-full px-2 border-l border-[#10B981]/30 text-[11px] font-medium text-[var(--ng-muted)] hover:text-[#EF4444] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3 h-3 shrink-0" />
              <span className="hidden 2xl:inline">Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenSignIn}
            title="Free Guest Trial (Labs 1–4) · Click to Sign In with Email"
            className="inline-flex items-center gap-1 h-8 px-2 rounded-md text-xs font-medium border bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#F59E0B] hover:bg-[#F59E0B]/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">{trialStatus.label}</span>
            <span className="lg:hidden">Sign In</span>
          </button>
        )}

        {/* Dual Theme Switcher (Light / Dark) */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-md text-xs font-medium bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)] transition-colors whitespace-nowrap shrink-0"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span className="hidden 2xl:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[var(--ng-accent)] shrink-0" />
              <span className="hidden 2xl:inline">Dark</span>
            </>
          )}
        </button>

        {/* Desktop Download Button */}
        <button
          type="button"
          onClick={onOpenDesktop}
          title="Download Desktop App (GitHub Releases /releases/latest) & Offline Lab Pack"
          aria-label="Desktop Download"
          className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-md text-xs font-medium bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:border-[var(--ng-accent)] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
          <span className="hidden 2xl:inline">Desktop</span>
        </button>

        <button
          type="button"
          onClick={onToggleFocusMode}
          title="Focus Mode (Hide chrome for maximum canvas space)"
          aria-label="Focus Mode"
          className="inline-flex items-center justify-center h-8 w-8 rounded-md text-[var(--ng-muted)] hover:text-[var(--ng-text)] bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] transition-colors shrink-0"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
        </button>

        {(sandboxMode || workspaceSection === 'lab') && !inspectorOpen && (
          <button
            type="button"
            onClick={onToggleInspector}
            title="Open Docked Inspector Drawer"
            aria-label="Open Inspector Drawer"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md text-[var(--ng-muted)] hover:text-[var(--ng-text)] bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] transition-colors shrink-0"
          >
            <PanelRightOpen className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings (Reset, Diagnostics, Review Mode, Export/Import JSON, Desktop & SHA-256)"
          aria-label="Settings"
          className="inline-flex items-center justify-center h-8 w-8 rounded-md text-[var(--ng-muted)] hover:text-[var(--ng-text)] bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] transition-colors shrink-0"
        >
          <Settings className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
        </button>
      </div>
    </header>
  );
};
