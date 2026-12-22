import React, { useState } from 'react';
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
    color: 'text-[#8B5CF6]',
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
    color: 'text-[#8B5CF6]',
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
  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#14141B] border border-white/[0.12] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F5]">Workspace Overview</h2>
              <p className="text-xs text-[#A1A1AA]">NetGit Academy · Hardware &amp; Protocol Lab</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
            aria-label="Close tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  idx === stepIdx ? 'bg-[#8B5CF6]' : idx < stepIdx ? 'bg-[#10B981]' : 'bg-white/10'
                }`}
                aria-label={`Tour step ${idx + 1}`}
              />
            ))}
          </div>

          <div className="rounded-lg p-4 bg-[#1A1A23] border border-white/[0.08] space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-md bg-white/[0.04] border border-white/[0.08]">
                <Icon className={`w-4 h-4 ${step.color}`} />
              </div>
              <h3 className="text-sm font-semibold text-[#F4F4F5]">{step.title}</h3>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">{step.body}</p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-white/[0.02] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5]"
          >
            Skip
          </button>
          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-white/[0.1] text-[#F4F4F5] hover:bg-white/[0.05]"
              >
                Back
              </button>
            )}
            {stepIdx < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-[#0E0E12]"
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
