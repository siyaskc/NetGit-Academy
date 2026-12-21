import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Download,
  Filter,
  Lock,
  Settings,
  Unlock,
  Upload,
  Zap,
} from 'lucide-react';
import { LabDefinition, LabLockStatus, TrackId, isModuleUnlocked } from '@netgit/engine';

export type TrackFilter = 'All' | TrackId;

interface LearningPathSidebarProps {
  open: boolean;
  labs: LabDefinition[];
  activeLabId: string;
  activeModule: number;
  workspaceSection: 'learn' | 'lab';
  completedLabIds: string[];
  lockMap: Record<string, LabLockStatus>;
  unlockAllReviewMode: boolean;
  moduleQuestionCounts?: Record<number, { solved: number; total: number }>;
  filter: TrackFilter;
  onFilterChange: (filter: TrackFilter) => void;
  onSelectLab: (labId: string) => void;
  onSelectLearnModule: (moduleNum: number) => void;
  onOpenSettings: () => void;
  onOpenDownload: () => void;
  onExportProgress: () => void;
  onImportProgress: (jsonText: string) => { ok: boolean; message: string };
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
  labs,
  activeLabId,
  activeModule,
  workspaceSection,
  completedLabIds,
  lockMap,
  unlockAllReviewMode,
  moduleQuestionCounts,
  filter,
  onFilterChange,
  onSelectLab,
  onSelectLearnModule,
  onOpenSettings,
  onOpenDownload,
  onExportProgress,
  onImportProgress,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importNotice, setImportNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({ 1: true });

  const activeLab = labs.find((l) => l.id === activeLabId);

  // Auto-expand the module containing the currently active lab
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportProgress(text);
      setImportNotice(res);
      setTimeout(() => setImportNotice(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <aside className="w-72 xl:w-80 shrink-0 border-r border-white/[0.08] bg-[#14141B] flex flex-col min-h-0">
      {/* Curriculum Progress */}
      <div className="p-3.5 border-b border-white/[0.08] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#F4F4F5] tracking-tight">Curriculum (18 Modules)</span>
          <span className="font-mono text-[11px] text-[#A1A1AA]">
            <span className="text-[#10B981] font-semibold">{completedCount}</span> / {labs.length}
          </span>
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
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1 text-[#8B5CF6] hover:underline"
          >
            <Settings className="w-2.5 h-2.5" />
            <span>Options</span>
          </button>
        </div>
      </div>

      {/* Track Filter */}
      <div className="px-3 py-2 border-b border-white/[0.08]">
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

      {/* 18 Modules Accordion List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {moduleGroups.map((group) => {
          const isOpen = Boolean(expandedModules[group.module]);
          const doneInModule = group.labs.filter((l) => completedLabIds.includes(l.id)).length;
          const totalInModule = group.labs.length;
          const modPct = totalInModule > 0 ? Math.round((doneInModule / totalInModule) * 100) : 0;
          const containsActive = group.labs.some((l) => l.id === activeLabId);
          const isActiveLearn = workspaceSection === 'learn' && activeModule === group.module;
          const quizStats = moduleQuestionCounts?.[group.module];
          const modUnlocked = isModuleUnlocked(labs, group.module, lockMap);

          return (
            <div
              key={group.module}
              className={`rounded-lg border overflow-hidden ${
                containsActive || isActiveLearn
                  ? 'border-[#8B5CF6]/45 bg-[#1A1A23]/80'
                  : 'border-white/[0.07] bg-white/[0.015]'
              }`}
            >
              <div className="px-2.5 py-2 space-y-1.5">
                <div className="flex items-start justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedModules((prev) => ({
                        ...prev,
                        [group.module]: !prev[group.module],
                      }))
                    }
                    className="flex items-start gap-1.5 min-w-0 flex-1 text-left hover:opacity-90"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0 mt-0.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0 mt-0.5" />
                    )}
                    <span className={`text-xs font-semibold leading-snug ${modUnlocked ? 'text-[#F4F4F5]' : 'text-[#A1A1AA]'}`}>
                      {!modUnlocked && <Lock className="w-3 h-3 inline mr-1 text-[#A1A1AA]/75" />}
                      {group.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectLearnModule(group.module)}
                    title="Open module theory lesson & knowledge check"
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

                {/* Module Progress Bar */}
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
                    const isActive = workspaceSection === 'lab' && lab.id === activeLabId;
                    const isDone = completedLabIds.includes(lab.id);
                    const isFault = lab.module === 18 || (lab.faults && lab.faults.length > 0);
                    const lockInfo = lockMap[lab.id] ?? { unlocked: true };
                    const unlocked = lockInfo.unlocked;

                    return (
                      <button
                        key={lab.id}
                        type="button"
                        onClick={() => onSelectLab(lab.id)}
                        title={
                          unlocked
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

      {/* Offline Progress Export / Import */}
      <div className="p-3 border-t border-white/[0.08] bg-[#14141B] space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">
          Local Progress Backup
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportProgress}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] text-[#F4F4F5] hover:border-[#8B5CF6]/50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-white/[0.08] bg-white/[0.03] text-[#F4F4F5] hover:border-[#8B5CF6]/50 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#10B981]" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <button
          type="button"
          onClick={onOpenDownload}
          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-[#8B5CF6]/35 bg-[#7C3AED]/15 text-[#F4F4F5] hover:bg-[#7C3AED]/25 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#8B5CF6]" />
          <span>Desktop App &amp; Offline Pack</span>
        </button>
        {importNotice && (
          <div
            className={`text-[11px] px-2 py-1 rounded border ${
              importNotice.ok
                ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                : 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#EF4444]'
            }`}
          >
            {importNotice.message}
          </div>
        )}
      </div>
    </aside>
  );
};
