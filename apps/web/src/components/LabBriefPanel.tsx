import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Cpu,
  Lightbulb,
  Loader2,
  Network,
  Target,
  Zap,
} from 'lucide-react';
import {
  CheckResult,
  GradeReport,
  LabDefinition,
  LabFault,
  LabLiveProgress,
} from '@netgit/engine';
import { renderInlineCode } from '../utils/inlineCode';

interface LabBriefPanelProps {
  lab: LabDefinition;
  progress: LabLiveProgress;
  sandboxMode: boolean;
  activeFault: LabFault | null;
  lastGrade: GradeReport | null;
  taskResults: Record<string, CheckResult>;
  onCheckTask: (checkId: string) => void;
  onCheckAll: () => void;
  onOpenLearn: () => void;
}

export const LabBriefPanel: React.FC<LabBriefPanelProps> = ({
  lab,
  progress,
  sandboxMode,
  activeFault,
  lastGrade,
  taskResults,
  onCheckTask,
  onCheckAll,
  onOpenLearn,
}) => {
  const [revealRootCause, setRevealRootCause] = useState(false);
  const [mistakesExpanded, setMistakesExpanded] = useState(false);

  useEffect(() => {
    setRevealRootCause(false);
    setMistakesExpanded(false);
  }, [lab.id, activeFault?.id]);

  if (sandboxMode) {
    return (
      <div className="p-4 sm:p-5 space-y-5 overflow-y-auto h-full">
        <div className="rounded-xl p-4 bg-[var(--ng-elevated)] border border-[var(--ng-accent)]/35 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ng-accent)]">
            Free-Play Bench
          </div>
          <h3 className="text-sm font-semibold text-[var(--ng-text)]">Sandbox Hardware Rack</h3>
          <p className="text-xs text-[var(--ng-muted)] leading-relaxed">
            Open <strong className="text-[var(--ng-text)]">Devices &amp; Cables</strong> above the
            canvas to place PCs, Laptops, Switches, Routers, Firewalls, and Hubs. Wire links directly,
            inspect hardware settings in <strong className="text-[var(--ng-text)]">CLI</strong>, and
            trace frames live in <strong className="text-[var(--ng-text)]">Packets</strong>.
          </p>
        </div>
      </div>
    );
  }

  const briefing = lab.briefing;

  return (
    <div className="p-4 sm:p-5 space-y-5 overflow-y-auto h-full">
      {/* Title & TryHackMe-Style Completion Meter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--ng-accent)]">
            <span>M{lab.module}</span>
            <span className="opacity-40">/</span>
            <span>{lab.track}</span>
            <span className="opacity-40">/</span>
            <span className="text-[var(--ng-muted)]">{lab.difficulty}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--ng-muted)]">
            <Clock className="w-3 h-3" />
            ~{lab.estimatedMinutes}m
          </span>
        </div>

        <h3 className="text-base font-semibold tracking-tight text-[var(--ng-text)] leading-snug">
          {lab.title}
        </h3>

        {/* Live Lab Completion Bar */}
        <div className="rounded-xl p-3 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--ng-text)]">Lab Progress</span>
            <span
              className={`font-mono text-[11px] font-semibold ${
                progress.percent === 100 ? 'text-[#10B981]' : 'text-[var(--ng-accent)]'
              }`}
            >
              {progress.percent}% Complete
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--ng-elevated)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progress.percent === 100 ? 'bg-[#10B981]' : 'bg-[var(--ng-accent)]'
              }`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--ng-muted)]">
            <span>
              Checkpoints: {progress.verifiedTasks}/{progress.totalTasks} verified
            </span>
            <span>
              Hardware: {progress.placedDevices}/{progress.expectedDevices} · Links{' '}
              {progress.connectedCables}/{progress.expectedCables}
            </span>
          </div>
        </div>
      </div>

      {/* Active Fault Incident Banner */}
      {activeFault && (
        <div
          className={`rounded-xl p-3.5 border space-y-2 ${
            lastGrade?.passed
              ? 'bg-[#10B981]/10 border-[#10B981]/35'
              : 'bg-[#F59E0B]/10 border-[#F59E0B]/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                lastGrade?.passed ? 'text-[#10B981]' : 'text-[#F59E0B]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{lastGrade?.passed ? `Solved: ${activeFault.title}` : 'Fault Drill Active'}</span>
            </span>
            {!lastGrade?.passed && (
              <button
                type="button"
                onClick={() => setRevealRootCause((v) => !v)}
                className="text-[11px] font-medium text-[#F59E0B] hover:underline"
              >
                {revealRootCause ? 'Hide Cause' : 'Reveal Cause'}
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--ng-text)] leading-relaxed">
            <span className="text-[var(--ng-muted)]">Symptom: </span>
            {activeFault.symptom}
          </p>
          {(lastGrade?.passed || revealRootCause) && (
            <div className="pt-2 border-t border-[var(--ng-border)] text-xs space-y-0.5">
              <div className="text-[#10B981] font-medium">Root Cause:</div>
              <p className="text-[var(--ng-text)] leading-relaxed">{activeFault.rootCause}</p>
            </div>
          )}
        </div>
      )}

      {/* 1. Scenario */}
      <section className="rounded-xl p-4 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
          <Cpu className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
          <span>Scenario</span>
        </div>
        <p className="text-xs text-[var(--ng-text)] leading-relaxed">
          {renderInlineCode(briefing.scenario)}
        </p>
      </section>

      {/* 2. Requirements Checklist with Live Status Pills (Pending / In Progress / Verified) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            <Target className="w-3.5 h-3.5 text-[#10B981]" />
            <span>
              Requirements Checklist ({progress.verifiedTasks}/{lab.checks.length})
            </span>
          </div>
          <button
            type="button"
            onClick={onCheckAll}
            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
          >
            Check All
          </button>
        </div>

        <div className="space-y-2">
          {briefing.stepTasks.map((task) => {
            const liveState = progress.taskStatus[task.checkId] ?? 'pending';
            const manualRes = taskResults[task.checkId];

            return (
              <div
                key={task.checkId}
                className={`rounded-xl p-3 border transition-colors ${
                  liveState === 'verified'
                    ? 'bg-[#10B981]/[0.07] border-[#10B981]/35'
                    : liveState === 'in_progress'
                      ? 'bg-[var(--ng-accent)]/[0.06] border-[var(--ng-accent)]/40'
                      : 'bg-[var(--ng-surface)] border-[var(--ng-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    {liveState === 'verified' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    ) : liveState === 'in_progress' ? (
                      <Loader2 className="w-4 h-4 text-[var(--ng-accent)] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--ng-muted)]/60 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--ng-text)]">
                          Task {task.step}: {task.title}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border ${
                            liveState === 'verified'
                              ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                              : liveState === 'in_progress'
                                ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)]/40 text-[var(--ng-accent)]'
                                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)]'
                          }`}
                        >
                          {liveState === 'verified'
                            ? 'Verified'
                            : liveState === 'in_progress'
                              ? 'In Progress'
                              : 'Pending'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--ng-muted)] leading-relaxed">
                        {renderInlineCode(task.instruction)}
                      </p>
                      {manualRes && (
                        <div
                          className={`text-[11px] font-mono pt-1 break-words ${
                            manualRes.passed ? 'text-[#10B981]' : 'text-[#F59E0B]'
                          }`}
                        >
                          {manualRes.detail}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCheckTask(task.checkId)}
                    className="px-2 py-1 rounded text-[10px] font-medium border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:border-[var(--ng-accent)] text-[var(--ng-text)] shrink-0"
                  >
                    Check
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Device & IP Addressing Table */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            <Network className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Device &amp; IP Addressing Table</span>
          </div>
          <span className="text-[10px] font-mono text-[var(--ng-muted)]">
            {briefing.addressingGuide.length} entries
          </span>
        </div>
        <div className="rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] font-mono">
            <thead>
              <tr className="border-b border-[var(--ng-border)] bg-[var(--ng-elevated)] text-[var(--ng-muted)]">
                <th className="py-2 px-2.5 font-medium">Device</th>
                <th className="py-2 px-2.5 font-medium">Port</th>
                <th className="py-2 px-2.5 font-medium">IP / Mode</th>
                <th className="py-2 px-2.5 font-medium">Link / Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ng-border)]">
              {briefing.addressingGuide.map((row, i) => (
                <tr key={`${row.device}-${row.interfaceName}-${i}`} className="hover:bg-[var(--ng-soft-hover)]">
                  <td className="py-2 px-2.5 align-top">
                    <div className="text-[var(--ng-text)] font-semibold">{row.device}</div>
                    <div className="text-[10px] font-sans text-[var(--ng-muted)]">{row.role}</div>
                  </td>
                  <td className="py-2 px-2.5 text-[var(--ng-accent)] align-top whitespace-nowrap">
                    {row.interfaceName}
                  </td>
                  <td className="py-2 px-2.5 text-[#10B981] align-top">{row.ipOrMask}</td>
                  <td className="py-2 px-2.5 align-top">
                    <div className="text-[var(--ng-text)]">{row.vlanOrZone}</div>
                    <div className="text-[10px] text-[var(--ng-muted)]">{row.cableHint}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Step-by-Step Guide & Lesson Jump */}
      <section className="rounded-xl p-3.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            <BookOpen className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>Step-by-Step Guide</span>
          </div>
          <button
            type="button"
            onClick={onOpenLearn}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ng-accent)] hover:underline"
          >
            <span>Open Lesson</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <ol className="space-y-1.5 text-[11px] text-[var(--ng-muted)] leading-relaxed">
          {lab.steps.map((s, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono text-[var(--ng-accent)] shrink-0">{idx + 1}.</span>
              <span>{renderInlineCode(s)}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Common Mistakes / Secret Hints (Collapsed by Default) */}
      {lab.hints.length > 0 && (
        <section className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/[0.05] overflow-hidden">
          <button
            type="button"
            onClick={() => setMistakesExpanded((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Common Mistakes &amp; Secret Hints ({lab.hints.length})</span>
            </span>
            {mistakesExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {mistakesExpanded && (
            <ul className="px-3.5 pb-3.5 pt-2 border-t border-[#F59E0B]/20 space-y-1.5 text-xs text-[var(--ng-text)]">
              {lab.hints.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[#F59E0B] text-[11px]">#{i + 1}</span>
                  <span className="leading-relaxed">{renderInlineCode(h)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
