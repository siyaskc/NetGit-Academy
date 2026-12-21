import React from 'react';
import {
  Activity,
  BookOpen,
  Boxes,
  CheckCircle2,
  Compass,
  Cpu,
  Download,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings,
  Unlock,
  Zap,
} from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';
import { LabDefinition, LabFault } from '@netgit/engine';

interface HeaderBarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeLab: LabDefinition;
  activeModule: number;
  workspaceSection: 'learn' | 'lab';
  onSectionChange: (section: 'learn' | 'lab') => void;
  simMode: 'realtime' | 'simulation';
  onToggleSimMode: () => void;
  sandboxMode: boolean;
  unlockAllReviewMode: boolean;
  activeFault: LabFault | null;
  onCheckLab: () => void;
  onResetLab: () => void;
  onInjectFault: () => void;
  onToggleSandbox: () => void;
  onOpenSettings: () => void;
  onOpenDownload: () => void;
  onOpenTour: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeLab,
  activeModule,
  workspaceSection,
  onSectionChange,
  simMode,
  onToggleSimMode,
  sandboxMode,
  unlockAllReviewMode,
  activeFault,
  onCheckLab,
  onResetLab,
  onInjectFault,
  onToggleSandbox,
  onOpenSettings,
  onOpenDownload,
  onOpenTour,
}) => {
  const isFaultLab = Boolean(activeLab.faults && activeLab.faults.length > 0);

  return (
    <header className="h-13 py-2 shrink-0 border-b border-white/[0.08] bg-[#14141B] px-3 sm:px-4 flex items-center justify-between gap-3 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Collapse curriculum' : 'Expand curriculum'}
          className="p-1.5 rounded-md border border-white/[0.08] bg-white/[0.02] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/20 transition-colors"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <NetGitLogo className="w-6 h-6" />
          <span className="font-semibold tracking-tight text-sm sm:text-base text-[#F4F4F5]">
            NetGit Academy
          </span>
        </div>

        <span className="hidden lg:inline-block h-4 w-px bg-white/[0.08] mx-1" />

        <a
          href="https://net-git.pages.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden xl:inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors shrink-0"
          title="NetGit Desktop"
        >
          <span>NetGit Desktop</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Active Module / Lab */}
      <div className="hidden md:flex flex-1 items-center justify-center gap-2 min-w-0 px-2 overflow-hidden">
        {sandboxMode ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#7C3AED]/15 text-[#F4F4F5] border border-[#7C3AED]/45 truncate">
            <Boxes className="w-3.5 h-3.5 text-[#8B5CF6]" />
            Sandbox Rack
          </span>
        ) : workspaceSection === 'learn' ? (
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#7C3AED]/15 border border-[#8B5CF6]/40 text-[#8B5CF6] shrink-0">
              Module {activeModule} · Theory
            </span>
            <span className="text-xs sm:text-sm font-medium text-[#F4F4F5] truncate">
              {activeLab.moduleTitle ?? `Module ${activeModule}`}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-white/[0.04] border border-white/[0.08] text-[#A1A1AA] shrink-0">
              M{activeLab.module} · Lab {String(activeLab.order).padStart(3, '0')}
            </span>
            <span className="text-xs sm:text-sm font-medium text-[#F4F4F5] truncate">
              {activeLab.title}
            </span>
            {unlockAllReviewMode && (
              <span className="hidden xl:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/30 shrink-0">
                <Unlock className="w-2.5 h-2.5" />
                Review
              </span>
            )}
            {activeFault && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30 shrink-0">
                <Zap className="w-3 h-3" />
                Fault
              </span>
            )}
          </div>
        )}
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!sandboxMode && (
          <div
            role="tablist"
            aria-label="Workspace Section"
            className="inline-flex rounded-md border border-white/[0.08] bg-[#0E0E12] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceSection === 'learn'}
              onClick={() => onSectionChange('learn')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                workspaceSection === 'learn'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Learn</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceSection === 'lab'}
              onClick={() => onSectionChange('lab')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                workspaceSection === 'lab'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Lab</span>
            </button>
          </div>
        )}

        {(sandboxMode || workspaceSection === 'lab') && (
          <button
            type="button"
            onClick={onToggleSimMode}
            title="Toggle Live Simulation (Hop-by-Hop Packet Trace)"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              simMode === 'simulation'
                ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                : 'bg-white/[0.02] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Live Sim</span>
          </button>
        )}

        {!sandboxMode && workspaceSection === 'lab' && (
          <button
            type="button"
            onClick={onCheckLab}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Check Lab</span>
          </button>
        )}

        {(sandboxMode || workspaceSection === 'lab') && (
          <div className="inline-flex rounded-md border border-white/[0.08] bg-white/[0.02] overflow-hidden">
            <button
              type="button"
              onClick={onResetLab}
              title={
                isFaultLab
                  ? 'Roll a new randomized fault scenario'
                  : 'Reset lab to baseline topology'
              }
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.05] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#A1A1AA]" />
              <span className="hidden xl:inline">Reset</span>
            </button>
            {!sandboxMode && (
              <button
                type="button"
                onClick={onInjectFault}
                title="Inject a realistic random network fault"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium border-l border-white/[0.08] text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Fault</span>
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSandbox}
          title="Sandbox Rack Mode"
          className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium border transition-colors ${
            sandboxMode
              ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-[#F4F4F5]'
              : 'bg-white/[0.02] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/20'
          }`}
        >
          <Boxes className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Sandbox</span>
        </button>

        <button
          type="button"
          onClick={onOpenDownload}
          title="Download Desktop App & Offline Lab Pack"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-white/[0.02] border border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-[#8B5CF6]/50 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#10B981]" />
          <span className="hidden xl:inline">Download App</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings, Sequential Lock & Review Mode"
          className="inline-flex items-center gap-1 p-1.5 rounded-md text-xs text-[#A1A1AA] hover:text-[#F4F4F5] bg-white/[0.02] border border-white/[0.08] hover:border-white/20 transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-3.5 h-3.5 text-[#8B5CF6]" />
        </button>

        <button
          type="button"
          onClick={onOpenTour}
          title="Quick Tour"
          className="inline-flex items-center gap-1 p-1.5 rounded-md text-xs text-[#A1A1AA] hover:text-[#F4F4F5] bg-white/[0.02] border border-white/[0.08] hover:border-white/20 transition-colors"
          aria-label="Quick Tour"
        >
          <Compass className="w-3.5 h-3.5 text-[#8B5CF6]" />
        </button>
      </div>
    </header>
  );
};
