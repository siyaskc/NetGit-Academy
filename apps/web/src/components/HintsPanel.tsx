import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Terminal,
} from 'lucide-react';
import { CommandChip, LabDefinition } from '@netgit/engine';
import { renderInlineCode } from '../utils/inlineCode';

interface HintsPanelProps {
  lab: LabDefinition;
  sandboxMode: boolean;
  onInsertCommand: (cmd: string) => void;
}

export const HintsPanel: React.FC<HintsPanelProps> = ({
  lab,
  sandboxMode,
  onInsertCommand,
}) => {
  const [hintsUnlocked, setHintsUnlocked] = useState(false);
  const [revealedHintCount, setRevealedHintCount] = useState(1);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [activeChip, setActiveChip] = useState<CommandChip | null>(null);

  useEffect(() => {
    setHintsUnlocked(false);
    setRevealedHintCount(1);
    setWalkthroughOpen(false);
    setActiveChip(null);
  }, [lab.id]);

  if (sandboxMode) {
    return (
      <div className="p-4 sm:p-5 space-y-3 text-xs text-[#A1A1AA]">
        <p className="rounded-xl p-4 bg-white/[0.02] border border-white/[0.08] leading-relaxed">
          Hints and walkthroughs apply to structured curriculum labs. In Sandbox Rack mode, press{' '}
          <code className="text-[#8B5CF6]">?</code> or <code className="text-[#8B5CF6]">Tab</code>{' '}
          directly inside the bottom CLI sheet to explore IOS syntax.
        </p>
      </div>
    );
  }

  const walkthroughSteps =
    lab.walkthrough && lab.walkthrough.length > 0 ? lab.walkthrough : lab.steps;

  return (
    <div className="p-4 sm:p-5 space-y-4 overflow-y-auto h-full">
      <div className="text-xs text-[#A1A1AA] leading-relaxed">
        Hints and walkthrough steps remain hidden by default so you can troubleshoot first without spoilers.
      </div>

      {/* TryHackMe-Style Locked Secret Hints */}
      {lab.hints.length > 0 && (
        <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.04] overflow-hidden">
          <button
            type="button"
            onClick={() => setHintsUnlocked((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#F59E0B] hover:bg-[#F59E0B]/10 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Need a hint? ({lab.hints.length} locked)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <span>{hintsUnlocked ? 'Hide' : 'Unlock'}</span>
              {hintsUnlocked ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {hintsUnlocked && (
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#F59E0B]/15 space-y-2.5">
              <ul className="space-y-2 text-xs text-[#F4F4F5]/90">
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
      <div className="rounded-xl border border-white/[0.1] bg-white/[0.02] overflow-hidden">
        <button
          type="button"
          onClick={() => setWalkthroughOpen((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.04] transition-colors"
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
          <div className="px-3.5 pb-3.5 pt-2.5 border-t border-white/[0.08] space-y-2 bg-[#0E0E12]/60">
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
        <div className="space-y-2.5 pt-1">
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
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${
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
            <div className="rounded-xl p-3.5 bg-[#1A1A23] border border-[#8B5CF6]/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs font-mono font-semibold text-[#8B5CF6]">
                  {activeChip.syntax}
                </code>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-[#A1A1AA]">
                  {activeChip.mode}
                </span>
              </div>
              <p className="text-xs text-[#F4F4F5]/90 leading-relaxed">{activeChip.description}</p>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
                <code className="text-[11px] font-mono text-[#10B981] truncate">
                  {activeChip.example}
                </code>
                <button
                  type="button"
                  onClick={() => onInsertCommand(activeChip.command)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-[#7C3AED]/20 hover:bg-[#7C3AED]/35 text-[#F4F4F5] shrink-0"
                >
                  <Terminal className="w-3 h-3 text-[#8B5CF6]" />
                  <span>Try in CLI</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
