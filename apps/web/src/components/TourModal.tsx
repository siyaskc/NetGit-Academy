import React, { useEffect, useState } from 'react';
import { Cable, CheckCircle2, Compass, Sliders, Terminal, X } from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';

interface TourModalProps {
  open: boolean;
  onClose: () => void;
}

const TOUR_STEPS = [
  {
    title: '1. Airy 2-Zone Workspace & 150 Briefed Labs',
    icon: Compass,
    color: 'text-[var(--ng-accent)]',
    body: 'Browse 18 modules & 150 labs from the top Module/Lab selector. Read the Scenario, Objectives, Addressing Table, and Step Tasks inside the collapsible Lab Brief drawer before cabling.',
  },
  {
    title: '2. Magnetic Snap-to-Port Cabling & Live Simulation',
    icon: Cable,
    color: 'text-[#10B981]',
    body: 'Work cleanly on an unobstructed hardware canvas with zoom/pan and snap-to-port sockets. Toggle Live Simulation in the header to trace MAC/IP/TTL/VLAN hops and drops inside Packets.',
  },
  {
    title: '3. Resizable Bottom CLI Sheet & Focus Mode',
    icon: Terminal,
    color: 'text-[var(--ng-accent)]',
    body: 'Expand or pop out the bottom CLI sheet anytime with Show, Clear, and Pop out presets, configure hardware visually inside Inspector CLI, or enter Focus Mode for maximum canvas room.',
  },
  {
    title: '4. Locked Hints, Review Mode & Offline Pack',
    icon: Sliders,
    color: 'text-[#F59E0B]',
    body: 'Hints and walkthroughs remain locked inside the Hints tab until unlocked. Toggle Review Mode, Progress JSON Export/Import, and Desktop Offline Packs inside Settings.',
  },
];

export const TourModal: React.FC<TourModalProps> = ({ open, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[85vh] rounded-xl bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--ng-border)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">Workspace Overview</h2>
              <p className="text-xs text-[var(--ng-text-muted)]">
                NetGit Academy · Hardware &amp; Protocol Lab
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
            aria-label="Close tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          <div className="flex items-center gap-2">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  idx === stepIdx
                    ? 'bg-[var(--ng-accent)]'
                    : idx < stepIdx
                      ? 'bg-[#10B981]'
                      : 'bg-[var(--ng-border)]'
                }`}
                aria-label={`Tour step ${idx + 1}`}
              />
            ))}
          </div>

          <div className="rounded-lg p-4 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-md bg-[var(--ng-surface)] border border-[var(--ng-border)]">
                <Icon className={`w-4 h-4 ${step.color}`} />
              </div>
              <h3 className="text-sm font-semibold text-[var(--ng-text)]">{step.title}</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--ng-text-muted)]">
              {step.body}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
          >
            Skip
          </button>
          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--ng-border)] text-[var(--ng-text)] hover:bg-[var(--ng-surface)]"
              >
                Back
              </button>
            )}
            {stepIdx < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-white"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Begin Lab
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
