import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Filter,
  Lock,
  Settings,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { LabDefinition, LabLockStatus, TrackId, isModuleUnlocked } from '@netgit/engine';
import { AuthSession, FREE_TRIAL_LAB_LIMIT, canAccessLabWithTrial } from '../auth/trialGate';
import { WorkspaceSection } from './HeaderBar';

export type TrackFilter = 'All' | TrackId;

interface LearningPathSidebarProps {
  open: boolean;
  onClose: () => void;
  labs: LabDefinition[];
  activeLabId: string;
  activeModule: number;
  workspaceSection: WorkspaceSection;
  sandboxMode: boolean;
  session: AuthSession;
  completedLabIds: string[];
  lockMap: Record<string, LabLockStatus>;
  unlockAllReviewMode: boolean;
  moduleQuestionCounts?: Record<number, { solved: number; total: number }>;
  filter: TrackFilter;
  onFilterChange: (filter: TrackFilter) => void;
  onSelectLab: (labId: string) => void;
  onSelectLearnModule: (moduleNum: number) => void;
  onSelectTrackView: () => void;
  onToggleSandbox: () => void;
  onOpenSettings: () => void;
}

const TRACK_TABS: Array<{ id: TrackFilter; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'ZERO', label: 'Zero' },
  { id: 'CCENT', label: 'CCENT' },
  { id: 'CCNA', label: 'CCNA' },
  { id: 'CCNP', label: 'CCNP' },
  { id: 'SECURITY', label: 'Security' },
];

export const LearningPathSidebar: React.FC<LearningPathSidebarProps> = ({
  open,
  onClose,
  labs,
  activeLabId,
  activeModule,
  workspaceSection,
  sandboxMode,
  session,
  completedLabIds,
  lockMap,
  unlockAllReviewMode,
  moduleQuestionCounts,
  filter,
  onFilterChange,
  onSelectLab,
  onSelectLearnModule,
  onSelectTrackView,
  onToggleSandbox,
  onOpenSettings,
}) => {
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({ 1: true });
  const activeLab = labs.find((l) => l.id === activeLabId);

  useEffect(() => {
    if (activeLab?.module) {
      setExpandedModules((prev) => ({ ...prev, [activeLab.module]: true }));
    }
  }, [activeLab?.module]);

  const moduleGroups = useMemo(() => {
    const filtered = labs.filter((lab) => {
      if (filter === 'All') return true;
      return lab.track === filter || Boolean(lab.tags?.includes(filter));
    });

    const groups = new Map<
      number,
      { module: number; title: string; track: TrackId; labs: LabDefinition[] }
    >();
    for (const lab of filtered) {
      const mNum = lab.module ?? 1;
      const existing = groups.get(mNum);
      if (existing) {
        existing.labs.push(lab);
      } else {
        groups.set(mNum, {
          module: mNum,
          title: lab.moduleTitle ?? `Module ${mNum}`,
          track: lab.track,
          labs: [lab],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) => a.module - b.module);
  }, [labs, filter]);

  if (!open) return null;

  const completedCount = labs.filter((l) => completedLabIds.includes(l.id)).length;
  const pct = labs.length > 0 ? Math.round((completedCount / labs.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Click-outside backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Curriculum Browser"
        className="relative z-10 w-80 max-w-[88vw] h-full border-r border-white/[0.08] bg-[#14141B] flex flex-col min-h-0 shadow-2xl"
      >
        {/* Drawer Header + Overall Progress */}
        <div className="p-4 border-b border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F4F4F5] tracking-tight">
              Curriculum (18 Modules)
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#A1A1AA]">
                <span className="text-[#10B981] font-semibold">{completedCount}</span> / {labs.length}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
                aria-label="Close curriculum browser"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                pct === 100 ? 'bg-[#10B981]' : 'bg-[#7C3AED]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
              {unlockAllReviewMode ? (
                <>
                  <Unlock className="w-3 h-3 text-[#10B981]" />
                  <span className="text-[#10B981]">Review Mode (All Unlocked)</span>
                </>
              ) : (
                <>
                  <Lock className="w-3 h-3 text-[#8B5CF6]" />
                  <span>Sequential Lock Active</span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1 text-[#8B5CF6] hover:underline"
            >
              <Settings className="w-2.5 h-2.5" />
              <span>Options</span>
            </button>
          </div>
        </div>

        {/* Tier / Track Filter */}
        <div className="px-3.5 py-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
            <Filter className="w-3 h-3" />
            <span>Tier / Track</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {TRACK_TABS.map((t) => {
              const active = filter === t.id;
              const tid = t.id;
              const count =
                tid === 'All'
                  ? labs.length
                  : labs.filter(
                      (l) => l.track === tid || Boolean((l.tags as string[] | undefined)?.includes(tid))
                    ).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onFilterChange(t.id)}
                  className={`px-1.5 py-1 rounded text-[11px] font-medium transition-colors border truncate ${
                    active
                      ? 'bg-[#7C3AED]/20 border-[#8B5CF6]/60 text-[#F4F4F5]'
                      : 'bg-white/[0.02] border-white/[0.06] text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]'
                  }`}
                >
                  {t.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* 18 Accordion Modules */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {moduleGroups.map((group) => {
            const isOpen = Boolean(expandedModules[group.module]);
            const doneInModule = group.labs.filter((l) => completedLabIds.includes(l.id)).length;
            const totalInModule = group.labs.length;
            const modPct = totalInModule > 0 ? Math.round((doneInModule / totalInModule) * 100) : 0;
            const isActiveLearn = workspaceSection === 'learn' && activeModule === group.module;
            const quizStats = moduleQuestionCounts?.[group.module];
            const modUnlocked = isModuleUnlocked(labs, group.module, lockMap);

            return (
              <div
                key={group.module}
                className="rounded-lg border border-white/[0.08] bg-[#0E0E12]/70 overflow-hidden"
              >
                <div className="p-2.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedModules((prev) => ({
                          ...prev,
                          [group.module]: !prev[group.module],
                        }))
                      }
                      className="flex items-start gap-1.5 text-left min-w-0 flex-1 group"
                    >
                      <span className="mt-0.5 text-[#A1A1AA] group-hover:text-[#F4F4F5]">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F4F4F5] leading-snug">
                          {!modUnlocked && (
                            <Lock className="w-3 h-3 text-[#F59E0B] shrink-0" />
                          )}
                          <span className="truncate">{group.title}</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectLearnModule(group.module);
                        onClose();
                      }}
                      title="Open module theory lesson & quiz"
                      className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 transition-colors ${
                        isActiveLearn
                          ? 'bg-[#7C3AED] border-[#8B5CF6] text-white'
                          : 'bg-white/[0.04] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-[#8B5CF6]/50'
                      }`}
                    >
                      <BookOpen className="w-2.5 h-2.5" />
                      <span>Info</span>
                      {quizStats && quizStats.solved >= quizStats.total && quizStats.total > 0 && (
                        <CheckCircle2 className="w-2.5 h-2.5 text-[#10B981]" />
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedModules((prev) => ({
                        ...prev,
                        [group.module]: !prev[group.module],
                      }))
                    }
                    className="w-full pl-5 flex items-center gap-2 text-left"
                  >
                    <div className="flex-1 h-1 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          doneInModule === totalInModule ? 'bg-[#10B981]' : 'bg-[#7C3AED]'
                        }`}
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-[#A1A1AA] shrink-0">
                      {doneInModule}/{totalInModule} done
                    </span>
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t border-white/[0.06] p-1.5 space-y-1 bg-[#0E0E12]/50">
                    {group.labs.map((lab) => {
                      const isActive =
                        !sandboxMode && workspaceSection === 'lab' && lab.id === activeLabId;
                      const isDone = completedLabIds.includes(lab.id);
                      const isFault = lab.module === 18 || (lab.faults && lab.faults.length > 0);
                      const lockInfo = lockMap[lab.id] ?? { unlocked: true };
                      const trialAllowed = canAccessLabWithTrial(lab, session).allowed;
                      const unlocked = trialAllowed && lockInfo.unlocked;

                      return (
                        <button
                          key={lab.id}
                          type="button"
                          onClick={() => {
                            onSelectLab(lab.id);
                            onClose();
                          }}
                          title={
                            !trialAllowed
                              ? `Sign In Required: Free Guest Trial covers Labs 1–${FREE_TRIAL_LAB_LIMIT}`
                              : unlocked
                                ? lab.title
                                : `Locked: Complete Lab ${String(lockInfo.prerequisiteLab?.order ?? '').padStart(3, '0')} first`
                          }
                          className={`w-full text-left rounded-md px-2 py-1.5 border transition-colors flex items-center gap-2 ${
                            isActive
                              ? 'bg-[#7C3AED]/15 border-[#8B5CF6]/60 text-[#F4F4F5]'
                              : !unlocked
                                ? 'bg-transparent border-transparent text-[#A1A1AA]/55 hover:bg-white/[0.02]'
                                : 'bg-transparent border-transparent hover:bg-white/[0.04] text-[#A1A1AA] hover:text-[#F4F4F5]'
                          }`}
                        >
                          <span className="shrink-0">
                            {isDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                            ) : !unlocked ? (
                              <Lock className="w-3.5 h-3.5 text-[#A1A1AA]/55" />
                            ) : isFault ? (
                              <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-[#A1A1AA]/45" />
                            )}
                          </span>
                          <span className="font-mono text-[10px] text-[#A1A1AA] shrink-0">
                            {String(lab.order).padStart(3, '0')}
                          </span>
                          <span className="text-[11px] font-medium truncate flex-1">
                            {lab.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Clean Footer Actions (90-Day Track, Sandbox & Settings) */}
        <div className="p-3 border-t border-white/[0.08] bg-[#14141B] space-y-2">
          <button
            type="button"
            onClick={() => {
              onSelectTrackView();
              onClose();
            }}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              workspaceSection === 'track'
                ? 'bg-[#7C3AED] border-[#8B5CF6] text-white'
                : 'bg-white/[0.03] border-white/[0.08] text-[#E4E4E7] hover:border-[#8B5CF6]/50'
            }`}
          >
            <span>90-Day Guided Track (12 Weeks)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onToggleSandbox();
                onClose();
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium border transition-colors ${
                sandboxMode
                  ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-[#F4F4F5]'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#E4E4E7] hover:border-[#8B5CF6]/50'
              }`}
            >
              <Boxes className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>{sandboxMode ? 'Exit Sandbox' : 'Sandbox'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium border border-white/[0.08] bg-white/[0.03] text-[#E4E4E7] hover:border-[#8B5CF6]/50 transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
