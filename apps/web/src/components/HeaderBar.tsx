import React from 'react';
import {
  Activity,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Maximize2,
  PanelRightOpen,
  Settings,
  Unlock,
  Zap,
} from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';
import { LabDefinition, LabFault } from '@netgit/engine';

interface HeaderBarProps {
  curriculumOpen: boolean;
  onToggleCurriculum: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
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
  onCheckLab,
  onToggleFocusMode,
  onOpenSettings,
}) => {
  return (
    <header className="h-12 shrink-0 border-b border-white/[0.08] bg-[#14141B] px-3 sm:px-4 flex items-center justify-between gap-2.5 z-20">
      {/* Left: Brand + Slim Module / Lab Selector */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <NetGitLogo className="w-6 h-6" />
          <span className="hidden sm:inline font-semibold tracking-tight text-sm text-[#F4F4F5]">
            NetGit Academy
          </span>
        </div>

        <span className="hidden sm:inline-block h-4 w-px bg-white/[0.08]" />

        <button
          type="button"
          onClick={onToggleCurriculum}
          aria-expanded={curriculumOpen}
          title="Select Module or Lab (18 Modules · 150 Labs)"
          className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs border transition-colors min-w-0 max-w-[260px] md:max-w-[360px] ${
            curriculumOpen
              ? 'bg-[#7C3AED]/20 border-[#8B5CF6]/60 text-[#F4F4F5]'
              : 'bg-[#0E0E12] border-white/[0.1] text-[#E4E4E7] hover:border-[#8B5CF6]/50'
          }`}
        >
          {sandboxMode ? (
            <>
              <Boxes className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
              <span className="font-medium truncate">Sandbox Rack</span>
            </>
          ) : workspaceSection === 'learn' ? (
            <>
              <span className="font-mono text-[11px] text-[#8B5CF6] shrink-0">
                M{activeModule}
              </span>
              <span className="truncate font-medium">
                {activeLab.moduleTitle ?? `Module ${activeModule}`}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-[11px] text-[#8B5CF6] shrink-0">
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
          <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" />
        </button>
      </div>

      {/* Right: Slim Controls (Learn/Lab, Live Simulation, Check Lab, Focus Mode, Inspector, Settings) */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {!sandboxMode && (
          <div
            role="tablist"
            aria-label="Workspace Mode"
            className="inline-flex rounded-md border border-white/[0.08] bg-[#0E0E12] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceSection === 'learn'}
              onClick={() => onSectionChange('learn')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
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
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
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
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              simMode === 'simulation'
                ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                : 'bg-white/[0.02] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Live Simulation</span>
            <span className="md:hidden">Live Sim</span>
          </button>
        )}

        {!sandboxMode && workspaceSection === 'lab' && (
          <button
            type="button"
            onClick={onCheckLab}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Check Lab</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleFocusMode}
          title="Focus Mode (Hide chrome for maximum canvas space)"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.02] border border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/20 transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#8B5CF6]" />
          <span className="hidden lg:inline">Focus Mode</span>
        </button>

        {(sandboxMode || workspaceSection === 'lab') && !inspectorOpen && (
          <button
            type="button"
            onClick={onToggleInspector}
            title="Open Docked Inspector Drawer"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-white/[0.02] border border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-[#8B5CF6]/50 transition-colors"
          >
            <PanelRightOpen className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span className="hidden xl:inline">Inspector</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings (Review Mode, Progress Backup, Desktop & Offline Pack)"
          aria-label="Settings"
          className="p-1.5 rounded-md text-[#A1A1AA] hover:text-[#F4F4F5] bg-white/[0.02] border border-white/[0.08] hover:border-white/20 transition-colors"
        >
          <Settings className="w-4 h-4 text-[#8B5CF6]" />
        </button>
      </div>
    </header>
  );
};
