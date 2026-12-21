import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Eye,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Terminal,
  XCircle,
  Zap,
} from 'lucide-react';
import { CheckResult, CommandChip, GradeReport, LabDefinition, LabFault } from '@netgit/engine';
import { renderInlineCode } from '../utils/inlineCode';

interface GuidePanelProps {
  lab: LabDefinition;
  sandboxMode: boolean;
  activeFault: LabFault | null;
  lastGrade: GradeReport | null;
  taskResults: Record<string, CheckResult>;
  onCheckTask: (checkId: string) => void;
  onCheckAll: () => void;
  onInsertCommand: (cmd: string) => void;
  onOpenLearn: () => void;
}

export const GuidePanel: React.FC<GuidePanelProps> = ({
  lab,
  sandboxMode,
  activeFault,
  lastGrade,
  taskResults,
  onCheckTask,
  onCheckAll,
  onInsertCommand,
  onOpenLearn,
}) => {
  const [hintsUnlocked, setHintsUnlocked] = useState(false);
  const [revealedHintCount, setRevealedHintCount] = useState(1);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [revealRootCause, setRevealRootCause] = useState(false);
  const [activeChip, setActiveChip] = useState<CommandChip | null>(null);

  // Reset locked secrets cleanly whenever lab or fault changes
  useEffect(() => {
    setHintsUnlocked(false);
    setRevealedHintCount(1);
    setWalkthroughOpen(false);
    setRevealRootCause(false);
    setActiveChip(null);
  }, [lab.id, activeFault?.id]);

  if (sandboxMode) {
    return (
      <div className="p-4 space-y-4 overflow-y-auto h-full">
        <div className="rounded-lg p-3.5 bg-[#1A1A23] border border-[#7C3AED]/35 space-y-1.5">
          <h3 className="text-sm font-semibold text-[#F4F4F5]">Sandbox Hardware Rack</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Drag Routers, L2/L3 Switches, Firewalls, PCs, Laptops, Servers, and Access Points onto
            the rack. Patch cables between sockets, switch to Simulation mode to trace PDUs, and
            configure ports visually or via IOS CLI.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#F4F4F5]">Bench Experiments</div>
          <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
            <li className="rounded-lg p-2.5 bg-white/[0.02] border border-white/[0.08]">
              1. Connect a Laptop wirelessly (<code className="text-[#8B5CF6]">Wlan0</code>) to an
              Access Point (<code className="text-[#8B5CF6]">AP1</code>) wired into an L2 Switch.
            </li>
            <li className="rounded-lg p-2.5 bg-white/[0.02] border border-white/[0.08]">
              2. Place a Firewall between LAN and Server, add an Extended ACL rule in the Firewall
              tab, and trace TCP:80 in Simulation mode.
            </li>
            <li className="rounded-lg p-2.5 bg-white/[0.02] border border-white/[0.08]">
              3. Wire parallel switch links and inspect STP blocking LEDs vs LACP EtherChannel.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const walkthroughSteps = lab.walkthrough && lab.walkthrough.length > 0 ? lab.walkthrough : lab.steps;
  const passedCount = lab.checks.filter((c) => taskResults[c.id]?.passed).length;

  return (
    <div className="p-4 space-y-3.5 overflow-y-auto h-full">
      {/* Objective Header */}
      <div className="rounded-lg p-3.5 bg-[#1A1A23] border border-white/[0.08] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B5CF6]">
            {lab.moduleTitle} · {lab.difficulty}
          </span>
          <button
            type="button"
            onClick={onOpenLearn}
            className="text-[11px] font-medium text-[#A1A1AA] hover:text-[#F4F4F5] underline underline-offset-2"
          >
            Read Theory
          </button>
        </div>
        <h3 className="text-sm font-semibold text-[#F4F4F5]">{lab.title}</h3>
        <p className="text-xs text-[#A1A1AA] leading-relaxed">{lab.objective}</p>
      </div>

      {/* Active Fault Drill Banner */}
      {activeFault && (
        <div
          className={`rounded-lg p-3 border space-y-1.5 ${
            lastGrade?.passed
              ? 'bg-[#10B981]/10 border-[#10B981]/35'
              : 'bg-[#F59E0B]/10 border-[#F59E0B]/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                lastGrade?.passed ? 'text-[#10B981]' : 'text-[#F59E0B]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{lastGrade?.passed ? `Solved: ${activeFault.title}` : 'Fault Drill Active'}</span>
            </div>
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
          <p className="text-xs text-[#F4F4F5]">
            <span className="text-[#A1A1AA]">Symptom: </span>
            {activeFault.symptom}
          </p>
          {(lastGrade?.passed || revealRootCause) && (
            <div className="pt-1.5 border-t border-white/[0.08] text-xs space-y-0.5">
              <div className="text-[#10B981] font-medium">Root Cause:</div>
              <p className="text-[#F4F4F5] leading-relaxed">{activeFault.rootCause}</p>
            </div>
          )}
        </div>
      )}

      {/* Structured Tasks with Per-Task Check Grading */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#F4F4F5]">
            Lab Tasks ({passedCount}/{lab.checks.length} Passed)
          </span>
          <button
            type="button"
            onClick={onCheckAll}
            className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white"
          >
            Check All
          </button>
        </div>

        <div className="space-y-1.5">
          {lab.checks.map((chk, idx) => {
            const res = taskResults[chk.id];
            const status = !res ? 'pending' : res.passed ? 'passed' : 'failed';

            return (
              <div
                key={chk.id}
                className={`rounded-lg p-2.5 border transition-colors ${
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
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    ) : status === 'failed' ? (
                      <XCircle className="w-3.5 h-3.5 text-[#EF4444] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-[#A1A1AA]/50 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#F4F4F5]">
                        Task {idx + 1}: {chk.label}
                      </div>
                      {res && (
                        <div
                          className={`text-[11px] font-mono mt-0.5 break-words ${
                            res.passed ? 'text-[#10B981]' : 'text-[#A1A1AA]'
                          }`}
                        >
                          {res.detail}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCheckTask(chk.id)}
                    className="px-2 py-0.5 rounded text-[10px] font-medium border border-white/[0.1] bg-white/[0.03] hover:border-[#8B5CF6] text-[#F4F4F5] shrink-0"
                  >
                    Check Task
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TryHackMe-Style Secret Hints (locked by default) */}
      {lab.hints.length > 0 && (
        <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/[0.04] overflow-hidden">
          <button
            type="button"
            onClick={() => setHintsUnlocked((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Need a hint? ({lab.hints.length} available)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <span>{hintsUnlocked ? 'Hide' : 'Unlock'}</span>
              {hintsUnlocked ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </span>
          </button>

          {hintsUnlocked && (
            <div className="px-3 pb-3 pt-2 border-t border-[#F59E0B]/15 space-y-2">
              <ul className="space-y-1.5 text-xs text-[#F4F4F5]/90">
                {lab.hints.slice(0, revealedHintCount).map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#F59E0B] font-mono text-[11px]">#{i + 1}</span>
                    <span className="leading-relaxed">{renderInlineCode(h)}</span>
                  </li>
                ))}
              </ul>
              {revealedHintCount < lab.hints.length && (
                <button
                  type="button"
                  onClick={() => setRevealedHintCount((c) => Math.min(lab.hints.length, c + 1))}
                  className="text-[11px] font-medium text-[#F59E0B] hover:underline"
                >
                  Show next hint ({revealedHintCount}/{lab.hints.length})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Simplest Way (Walkthrough) Collapsible Drawer (hidden by default) */}
      <div className="rounded-lg border border-white/[0.1] bg-white/[0.02] overflow-hidden">
        <button
          type="button"
          onClick={() => setWalkthroughOpen((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between gap-3 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.04] transition-colors"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <KeyRound className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
            <span className="truncate">Simplest Way (Walkthrough)</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] shrink-0">
            <Eye className="w-3 h-3" />
            <span>{walkthroughOpen ? 'Hide' : 'Reveal'}</span>
          </span>
        </button>

        {walkthroughOpen && (
          <div className="px-3 pb-3 pt-2 border-t border-white/[0.08] space-y-1.5 bg-[#0E0E12]/60">
            {walkthroughSteps.map((line, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-[#F4F4F5]/90 font-mono">
                <span className="text-[#8B5CF6] shrink-0">{i + 1}.</span>
                <span className="leading-relaxed break-words">{renderInlineCode(line)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clickable Command Reference Chips */}
      {lab.commandChips.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
            <HelpCircle className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Command Reference</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {lab.commandChips.map((chip) => {
              const selected = activeChip?.command === chip.command;
              return (
                <button
                  key={chip.command}
                  type="button"
                  onClick={() =>
                    setActiveChip((curr) => (curr?.command === chip.command ? null : chip))
                  }
                  className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                    selected
                      ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-[#F4F4F5]'
                      : 'bg-white/[0.03] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                >
                  {chip.command}
                </button>
              );
            })}
          </div>

          {activeChip && (
            <div className="rounded-lg p-3 bg-[#1A1A23] border border-[#8B5CF6]/35 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs font-mono font-semibold text-[#8B5CF6]">
                  {activeChip.syntax}
                </code>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[#A1A1AA]">
                  {activeChip.mode}
                </span>
              </div>
              <p className="text-xs text-[#F4F4F5]/90 leading-relaxed">{activeChip.description}</p>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                <code className="text-[11px] font-mono text-[#10B981] truncate">
                  {activeChip.example}
                </code>
                <button
                  type="button"
                  onClick={() => onInsertCommand(activeChip.command)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-white/[0.05] hover:bg-[#7C3AED]/25 text-[#F4F4F5] shrink-0"
                >
                  <Terminal className="w-3 h-3 text-[#8B5CF6]" />
                  <span>Try</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
