import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  Network,
  RotateCcw,
  Target,
  XCircle,
  Zap,
} from 'lucide-react';
import { CheckResult, GradeReport, LabDefinition, LabFault } from '@netgit/engine';
import { renderInlineCode } from '../utils/inlineCode';

interface LabBriefPanelProps {
  lab: LabDefinition;
  sandboxMode: boolean;
  activeFault: LabFault | null;
  lastGrade: GradeReport | null;
  taskResults: Record<string, CheckResult>;
  onCheckTask: (checkId: string) => void;
  onCheckAll: () => void;
  onResetLab: () => void;
  onInjectFault: () => void;
  onOpenLearn: () => void;
}

export const LabBriefPanel: React.FC<LabBriefPanelProps> = ({
  lab,
  sandboxMode,
  activeFault,
  lastGrade,
  taskResults,
  onCheckTask,
  onCheckAll,
  onResetLab,
  onInjectFault,
  onOpenLearn,
}) => {
  const [revealRootCause, setRevealRootCause] = useState(false);

  useEffect(() => {
    setRevealRootCause(false);
  }, [lab.id, activeFault?.id]);

  if (sandboxMode) {
    return (
      <div className="p-4 sm:p-5 space-y-5 overflow-y-auto h-full">
        <div className="rounded-xl p-4 bg-[#1A1A23] border border-[#7C3AED]/35 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B5CF6]">
            Free-Play Bench
          </div>
          <h3 className="text-sm font-semibold text-[#F4F4F5]">Sandbox Hardware Rack</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Use the <strong className="text-[#F4F4F5]">+ Devices</strong> palette on the canvas to
            place Routers, L2/L3 Switches, Firewalls, PCs, Laptops, Servers, or Access Points.
            Connect sockets with <strong className="text-[#F4F4F5]">Plug Cable</strong>, inspect
            hardware settings in the <strong className="text-[#F4F4F5]">CLI</strong> tab, and
            trace frames live in <strong className="text-[#F4F4F5]">Packets</strong>.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#F4F4F5]">Suggested Experiments</div>
          <ul className="space-y-2 text-xs text-[#A1A1AA]">
            <li className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.08]">
              1. Associate a Laptop (<code className="text-[#8B5CF6]">Wlan0</code>) to an Access
              Point wired into a Trunk uplink.
            </li>
            <li className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.08]">
              2. Place a Firewall between LAN and Server, add an Extended ACL in Device Config, and
              trace TCP:80 in Packets.
            </li>
            <li className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.08]">
              3. Connect parallel switches to inspect Spanning Tree port roles vs LACP links.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const briefing = lab.briefing;
  const passedCount = lab.checks.filter((c) => taskResults[c.id]?.passed).length;

  return (
    <div className="p-4 sm:p-5 space-y-5 overflow-y-auto h-full">
      {/* Header & Quick Reset / Fault Actions */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#8B5CF6]">
            <span>M{lab.module}</span>
            <span className="text-white/25">/</span>
            <span>{lab.track}</span>
            <span className="text-white/25">/</span>
            <span className="text-[#A1A1AA]">{lab.difficulty}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA]">
            <Clock className="w-3 h-3" />
            ~{lab.estimatedMinutes}m
          </span>
        </div>

        <h3 className="text-base font-semibold tracking-tight text-[#F4F4F5] leading-snug">
          {lab.title}
        </h3>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onResetLab}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-[#E4E4E7] transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-[#A1A1AA]" />
            <span>Reset Lab</span>
          </button>
          <button
            type="button"
            onClick={onInjectFault}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 border border-[#F59E0B]/30 text-[#F59E0B] transition-colors"
          >
            <Zap className="w-3 h-3" />
            <span>{activeFault ? 'New Fault' : 'Inject Fault'}</span>
          </button>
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
          <p className="text-xs text-[#F4F4F5] leading-relaxed">
            <span className="text-[#A1A1AA]">Symptom: </span>
            {activeFault.symptom}
          </p>
          {(lastGrade?.passed || revealRootCause) && (
            <div className="pt-2 border-t border-white/[0.08] text-xs space-y-0.5">
              <div className="text-[#10B981] font-medium">Root Cause:</div>
              <p className="text-[#F4F4F5] leading-relaxed">{activeFault.rootCause}</p>
            </div>
          )}
        </div>
      )}

      {/* 1. Scenario / Context */}
      <section className="rounded-xl p-4 bg-[#14141B] border border-white/[0.08] space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
          <Cpu className="w-3.5 h-3.5 text-[#8B5CF6]" />
          <span>Scenario &amp; Context</span>
        </div>
        <p className="text-xs text-[#D4D4D8] leading-relaxed">
          {renderInlineCode(briefing.scenario)}
        </p>
      </section>

      {/* 2. Objectives Checklist */}
      <section className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
          <Target className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Objectives</span>
        </div>
        <ul className="space-y-1.5 rounded-xl p-3.5 bg-white/[0.02] border border-white/[0.08]">
          {briefing.objectives.map((obj, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs text-[#D4D4D8] leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] mt-1.5 shrink-0" />
              <span>{renderInlineCode(obj)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Topology & Addressing Guide */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
            <Network className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Topology &amp; Addressing Guide</span>
          </div>
          <span className="text-[10px] font-mono text-[#A1A1AA]">
            {briefing.addressingGuide.length} entries
          </span>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#0E0E12] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px] font-mono">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#A1A1AA]">
                <th className="py-2 px-2.5 font-medium">Device</th>
                <th className="py-2 px-2.5 font-medium">Port</th>
                <th className="py-2 px-2.5 font-medium">IP / Mode</th>
                <th className="py-2 px-2.5 font-medium">Link / Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {briefing.addressingGuide.map((row, i) => (
                <tr key={`${row.device}-${row.interfaceName}-${i}`} className="hover:bg-white/[0.02]">
                  <td className="py-2 px-2.5 align-top">
                    <div className="text-[#F4F4F5] font-semibold">{row.device}</div>
                    <div className="text-[10px] font-sans text-[#71717A]">{row.role}</div>
                  </td>
                  <td className="py-2 px-2.5 text-[#8B5CF6] align-top whitespace-nowrap">
                    {row.interfaceName}
                  </td>
                  <td className="py-2 px-2.5 text-[#10B981] align-top">{row.ipOrMask}</td>
                  <td className="py-2 px-2.5 align-top">
                    <div className="text-[#D4D4D8]">{row.vlanOrZone}</div>
                    <div className="text-[10px] text-[#71717A]">{row.cableHint}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Step-by-Step Tasks Mapped Directly to Check Lab Assertions */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#F4F4F5]">
            Step-by-Step Tasks ({passedCount}/{lab.checks.length})
          </span>
          <button
            type="button"
            onClick={onCheckAll}
            className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white transition-colors"
          >
            Check All
          </button>
        </div>

        <div className="space-y-2">
          {briefing.stepTasks.map((task) => {
            const res = taskResults[task.checkId];
            const status = !res ? 'pending' : res.passed ? 'passed' : 'failed';

            return (
              <div
                key={task.checkId}
                className={`rounded-xl p-3 border transition-colors ${
                  status === 'passed'
                    ? 'bg-[#10B981]/[0.06] border-[#10B981]/30'
                    : status === 'failed'
                      ? 'bg-[#EF4444]/[0.06] border-[#EF4444]/30'
                      : 'bg-white/[0.02] border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    {status === 'passed' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    ) : status === 'failed' ? (
                      <XCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#A1A1AA]/50 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-semibold text-[#F4F4F5]">
                        Step {task.step}: {task.title}
                      </div>
                      <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                        {renderInlineCode(task.instruction)}
                      </p>
                      {res && (
                        <div
                          className={`text-[11px] font-mono pt-1 break-words ${
                            res.passed ? 'text-[#10B981]' : 'text-[#F59E0B]'
                          }`}
                        >
                          {res.detail}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCheckTask(task.checkId)}
                    className="px-2 py-1 rounded text-[10px] font-medium border border-white/[0.1] bg-white/[0.03] hover:border-[#8B5CF6] text-[#F4F4F5] shrink-0"
                  >
                    Check
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Prerequisites & Concept Link */}
      <section className="rounded-xl p-3.5 bg-[#1A1A23] border border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
            <BookOpen className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Prerequisites &amp; Concept</span>
          </div>
          <button
            type="button"
            onClick={onOpenLearn}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B5CF6] hover:text-[#A78BFA]"
          >
            <span>Open Lesson</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <ul className="space-y-1 text-[11px] text-[#A1A1AA] leading-relaxed">
          {briefing.prerequisites.map((pre, i) => (
            <li key={i}>• {pre}</li>
          ))}
        </ul>

        <div className="pt-1.5 border-t border-white/[0.06] text-[11px] text-[#D4D4D8]">
          <span className="font-mono text-[#8B5CF6]">Focus:</span> {briefing.learnModuleLink.conceptSummary}
        </div>
      </section>
    </div>
  );
};
