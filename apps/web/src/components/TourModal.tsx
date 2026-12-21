import React, { useState } from 'react';
import { Cable, CheckCircle2, Compass, Sliders, Terminal, X } from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';

interface TourModalProps {
  open: boolean;
  onClose: () => void;
}

const TOUR_STEPS = [
  {
    title: '1. 18 Modules · 150 Labs (Zero-to-Hard Security)',
    icon: Compass,
    color: 'text-[#8B5CF6]',
    body: 'Progress sequentially from Zero-to-Basics, CCENT Foundations, CCNA Switching/Routing, CCNP Enterprise/WAN, through Hard Security. Toggle Unlock All (Review Mode) in Settings anytime.',
  },
  {
    title: '2. Magnetic Snap-to-Port Cabling & Live Simulation',
    icon: Cable,
    color: 'text-[#10B981]',
    body: 'Zoom/pan cleanly across hardware panels, snap patch/fiber/console/wireless cables to sockets, and toggle Live Sim in the header to trace MAC, IP, TTL, VLAN tags, and exact drop reasons.',
  },
  {
    title: '3. Web + Offline Desktop App (Identical UI)',
    icon: Sliders,
    color: 'text-[#8B5CF6]',
    body: 'Click any port for visual Ports, IP & VLANs, Firewall ACLs, Routing, or Cables—or switch to the synced CLI Terminal. Export Offline Lab Packs or download the desktop bundle.',
  },
  {
    title: '4. Locked Hints, Walkthroughs & Task Grading',
    icon: Terminal,
    color: 'text-[#F59E0B]',
    body: 'Verify each requirement with Check Task or run Check Lab to unlock Lab N+1. Hints remain hidden behind "Need a hint?" with exact steps in "Simplest Way (Walkthrough)".',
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
