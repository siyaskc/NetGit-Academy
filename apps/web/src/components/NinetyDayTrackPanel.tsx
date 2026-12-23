import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Lock,
  Sparkles,
  Zap,
} from 'lucide-react';
import { LabDefinition, LabLockStatus } from '@netgit/engine';
import { AuthSession, FREE_TRIAL_LAB_LIMIT, canAccessLabWithTrial } from '../auth/trialGate';
import { NINETY_DAY_PHASES, buildNinetyDayRoadmap, getActiveSprintWeek } from '../tracks/ninetyDayTrack';

interface NinetyDayTrackPanelProps {
  labs: LabDefinition[];
  completedLabIds: string[];
  lockMap: Record<string, LabLockStatus>;
  session: AuthSession;
  onSelectLab: (labId: string) => void;
  onRequireSignIn: (reason: string) => void;
}

export const NinetyDayTrackPanel: React.FC<NinetyDayTrackPanelProps> = ({
  labs,
  completedLabIds,
  lockMap,
  session,
  onSelectLab,
  onRequireSignIn,
}) => {
  const roadmap = useMemo(() => buildNinetyDayRoadmap(labs), [labs]);
  const activeWeek = useMemo(
    () => getActiveSprintWeek(roadmap, completedLabIds),
    [roadmap, completedLabIds]
  );

  const [selectedPhase, setSelectedPhase] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [expandedWeek, setExpandedWeek] = useState<number>(activeWeek);

  const completedSet = useMemo(() => new Set(completedLabIds), [completedLabIds]);
  const totalCompleted = labs.filter((l) => completedSet.has(l.id)).length;
  const totalPct = labs.length > 0 ? Math.round((totalCompleted / labs.length) * 100) : 0;

  const visibleSprints =
    selectedPhase === 0 ? roadmap : roadmap.filter((w) => w.phaseNumber === selectedPhase);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Track Summary Card */}
        <section className="rounded-xl p-5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ng-accent)]">
                <Calendar className="w-3.5 h-3.5" />
                <span>2–3 Month Guided Study Track · 12 Weekly Sprints</span>
              </div>
              <h1 className="text-lg font-semibold text-[var(--ng-text)] tracking-tight">
                90-Day Network Engineering Mastery Plan
              </h1>
              <p className="text-xs text-[var(--ng-text-muted)] max-w-2xl leading-relaxed">
                Structured pace of ~12 labs per week progressing from physical cables and subnetting
                to OSPF routing, NAT, firewalls, and 4-layer red/blue fault recovery.
              </p>
            </div>

            <div className="rounded-lg px-3.5 py-2.5 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] shrink-0 text-right space-y-0.5">
              <div className="text-[10px] font-mono uppercase text-[var(--ng-text-muted)]">
                Current Pace
              </div>
              <div className="text-sm font-semibold text-[var(--ng-text)]">
                Week {activeWeek}{' '}
                <span className="text-[var(--ng-text-muted)] font-normal">/ 12</span>
              </div>
              <div className="text-[11px] font-mono text-[#10B981]">
                {totalCompleted}/{labs.length} Labs ({totalPct}%)
              </div>
            </div>
          </div>

          <div className="h-2 rounded-full bg-[var(--ng-surface-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--ng-accent)] transition-all duration-300"
              style={{ width: `${totalPct}%` }}
            />
          </div>

          {/* 4 Phase Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => setSelectedPhase(0)}
              className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                selectedPhase === 0
                  ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                  : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
              }`}
            >
              <div className="text-[10px] font-mono text-[var(--ng-accent)]">All 90 Days</div>
              <div className="text-xs font-medium mt-0.5">Weeks 1–12 ({labs.length})</div>
            </button>

            {NINETY_DAY_PHASES.map((phase) => {
              const active = selectedPhase === phase.phaseNumber;
              return (
                <button
                  key={phase.phaseNumber}
                  type="button"
                  onClick={() => setSelectedPhase(phase.phaseNumber)}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                      : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                  }`}
                >
                  <div className="text-[10px] font-mono text-[var(--ng-accent)]">
                    {phase.weeksLabel}
                  </div>
                  <div className="text-xs font-medium truncate mt-0.5">{phase.title}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Sprint Cards */}
        <div className="space-y-2.5">
          {visibleSprints.map((sprint) => {
            const doneCount = sprint.labs.filter((l) => completedSet.has(l.id)).length;
            const sprintPct =
              sprint.labs.length > 0 ? Math.round((doneCount / sprint.labs.length) * 100) : 0;
            const open = expandedWeek === sprint.week;
            const isCurrent = sprint.week === activeWeek;

            return (
              <div
                key={sprint.week}
                className={`rounded-xl border transition-colors overflow-hidden ${
                  isCurrent
                    ? 'bg-[var(--ng-surface)] border-[var(--ng-accent)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedWeek(open ? -1 : sprint.week)}
                  className="w-full p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-[var(--ng-surface-elevated)] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 text-[var(--ng-text-muted)]">
                      {open ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="px-2 py-0.5 rounded bg-[var(--ng-accent-soft)] text-[var(--ng-accent)] border border-[var(--ng-accent)]">
                          Week {sprint.week} · {sprint.dayRange}
                        </span>
                        <span className="text-[var(--ng-text-muted)]">{sprint.phaseTitle}</span>
                        {isCurrent && (
                          <span className="px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">
                            Current Sprint
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-[var(--ng-text)]">{sprint.title}</div>
                      <p className="text-xs text-[var(--ng-text-muted)]">{sprint.focusSummary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pl-7 sm:pl-0">
                    <div className="w-28 space-y-1 text-right">
                      <div className="text-[11px] font-mono text-[var(--ng-text-muted)]">
                        <span className="text-[var(--ng-text)] font-semibold">{doneCount}</span> /{' '}
                        {sprint.labs.length} labs
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--ng-surface-elevated)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            sprintPct === 100 ? 'bg-[#10B981]' : 'bg-[var(--ng-accent)]'
                          }`}
                          style={{ width: `${sprintPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {open && (
                  <div className="border-t border-[var(--ng-border)] p-3.5 bg-[var(--ng-surface-elevated)] grid grid-cols-1 md:grid-cols-2 gap-2">
                    {sprint.labs.map((lab) => {
                      const done = completedSet.has(lab.id);
                      const trialAccess = canAccessLabWithTrial(lab, session);
                      const seqUnlocked = Boolean(lockMap[lab.id]?.unlocked);
                      const isFreeLab = lab.order <= FREE_TRIAL_LAB_LIMIT;
                      const isFault = Boolean(lab.faults && lab.faults.length > 0);

                      return (
                        <button
                          key={lab.id}
                          type="button"
                          onClick={() => {
                            if (!trialAccess.allowed) {
                              onRequireSignIn(
                                `Lab ${String(lab.order).padStart(3, '0')} requires a free learner sign-in`
                              );
                              return;
                            }
                            onSelectLab(lab.id);
                          }}
                          className="rounded-lg p-3 border border-[var(--ng-border)] bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] text-left flex items-center justify-between gap-2.5 transition-colors group"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="mt-0.5 shrink-0">
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                              ) : !trialAccess.allowed || !seqUnlocked ? (
                                <Lock className="w-4 h-4 text-[#F59E0B]" />
                              ) : isFault ? (
                                <Zap className="w-4 h-4 text-[#F59E0B]" />
                              ) : (
                                <Circle className="w-4 h-4 text-[var(--ng-text-muted)] opacity-50" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[var(--ng-text-muted)]">
                                <span>Lab {String(lab.order).padStart(3, '0')}</span>
                                <span>·</span>
                                <span>M{lab.module}</span>
                                {!session.signedIn && isFreeLab && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-[#10B981]/15 text-[#10B981]">
                                    <Sparkles className="w-2.5 h-2.5" />
                                    Free Trial
                                  </span>
                                )}
                                {!trialAccess.allowed && (
                                  <span className="px-1.5 py-0.2 rounded bg-[var(--ng-accent-soft)] text-[var(--ng-accent)]">
                                    Sign In
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-medium text-[var(--ng-text)] truncate mt-0.5">
                                {lab.title}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--ng-text-muted)] group-hover:text-[var(--ng-accent)] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
