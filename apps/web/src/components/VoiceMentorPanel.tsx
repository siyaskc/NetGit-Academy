import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Lock,
  Pause,
  Play,
  Square,
  Terminal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LabDefinition, LabFault } from '@netgit/engine';
import { AuthSession, canAccessFullVoiceMentor, canAccessLabWithTrial } from '../auth/trialGate';
import {
  MentorSegmentKey,
  buildMentorScript,
  isSpeechSynthesisSupported,
  speakMentorSegments,
  stopSpeechPlayback,
} from '../voice/voiceMentor';

interface VoiceMentorPanelProps {
  lab: LabDefinition;
  activeFault: LabFault | null;
  session: AuthSession;
  onRequireSignIn: (reason: string) => void;
  onRunVerificationCommand: (command: string) => void;
}

const SPEED_OPTIONS = [0.85, 1.0, 1.15, 1.3];

export const VoiceMentorPanel: React.FC<VoiceMentorPanelProps> = ({
  lab,
  activeFault,
  session,
  onRequireSignIn,
  onRunVerificationCommand,
}) => {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [activeKey, setActiveKey] = useState<MentorSegmentKey | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);

  const script = useMemo(() => buildMentorScript(lab, activeFault), [lab, activeFault]);
  const fullMentorUnlocked = canAccessFullVoiceMentor(session);
  const labTrialAllowed = canAccessLabWithTrial(lab, session).allowed;
  const speechAvailable = isSpeechSynthesisSupported();

  // Stop speech when switching labs/faults cleanly
  useEffect(() => {
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
      cancelSpeechRef.current = null;
    }
    setPlaying(false);
    setActiveKey(null);
    return () => {
      stopSpeechPlayback();
    };
  }, [lab.id, activeFault?.id]);

  const handlePlay = (singleSegmentKey?: MentorSegmentKey) => {
    if (!labTrialAllowed) {
      onRequireSignIn('AI Voice Mentor coaching on Labs 5–150 requires a learner sign-in');
      return;
    }

    const playable = script.segments.filter((seg) => {
      if (singleSegmentKey && seg.key !== singleSegmentKey) return false;
      return fullMentorUnlocked || !seg.requiresFullAccess;
    });

    if (playable.length === 0) {
      onRequireSignIn('Full AI Voice Mentor (Mistake Alerts & Verification) requires Sign In');
      return;
    }

    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
    }
    setPlaying(true);
    cancelSpeechRef.current = speakMentorSegments(
      playable,
      speed,
      (key) => setActiveKey(key),
      () => {
        setPlaying(false);
        setActiveKey(null);
        cancelSpeechRef.current = null;
      }
    );
  };

  const handleStop = () => {
    if (cancelSpeechRef.current) {
      cancelSpeechRef.current();
      cancelSpeechRef.current = null;
    }
    setPlaying(false);
    setActiveKey(null);
  };

  return (
    <div className="p-4 sm:p-5 space-y-4 overflow-y-auto h-full">
      {/* Compact Audio & Speed Controls */}
      <div className="rounded-xl p-4 bg-[#14141B] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
            {speechAvailable ? (
              <Volume2 className="w-4 h-4 text-[#8B5CF6]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#F59E0B]" />
            )}
            <span>AI Voice Mentor</span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-[#A1A1AA]">
            {speechAvailable ? 'SpeechSynthesis' : 'Transcript Fallback'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!playing ? (
            <button
              type="button"
              onClick={() => handlePlay()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{fullMentorUnlocked ? 'Play Full Brief' : 'Play Scenario Preview'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#F59E0B]/20 border border-[#F59E0B] text-[#F59E0B]"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleStop}
            disabled={!playing && !activeKey}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border border-white/[0.1] bg-white/[0.03] text-[#A1A1AA] hover:text-[#F4F4F5] disabled:opacity-40"
            title="Stop audio coaching"
          >
            <Square className="w-3 h-3" />
            <span>Stop</span>
          </button>

          <div className="ml-auto flex items-center gap-1">
            {SPEED_OPTIONS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setSpeed(rate)}
                className={`px-1.5 py-1 rounded text-[10px] font-mono border transition-colors ${
                  speed === rate
                    ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-[#F4F4F5]'
                    : 'bg-[#0E0E12] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Coaching Script Segments */}
      <div className="space-y-2.5">
        {script.segments.map((seg) => {
          const locked = !fullMentorUnlocked && seg.requiresFullAccess;
          const isSpeaking = activeKey === seg.key;

          return (
            <div
              key={seg.key}
              className={`rounded-xl p-3.5 border transition-colors space-y-2 ${
                isSpeaking
                  ? 'bg-[#7C3AED]/12 border-[#8B5CF6]'
                  : locked
                    ? 'bg-[#0E0E12]/60 border-white/[0.06]'
                    : 'bg-white/[0.02] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F4F4F5]">{seg.label}</span>
                {locked ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRequireSignIn('Full AI Voice Mentor (Mistake Alerts & Verification) requires Sign In')
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[#7C3AED]/20 border border-[#8B5CF6]/45 text-[#8B5CF6] hover:text-white"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>Sign In</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePlay(seg.key)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-white/[0.04] hover:bg-[#7C3AED]/20 border border-white/[0.08] text-[#D4D4D8]"
                  >
                    <Play className="w-2.5 h-2.5 text-[#8B5CF6]" />
                    <span>Speak</span>
                  </button>
                )}
              </div>

              {locked ? (
                <p className="text-[11px] text-[#71717A] leading-relaxed">
                  Included with free learner Sign-In: tailored mistake prevention and IOS verification guidance for this lab.
                </p>
              ) : (
                <>
                  <p className="text-xs text-[#D4D4D8] leading-relaxed">{seg.text}</p>
                  {seg.commandHint && (
                    <div className="pt-1.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <code className="text-[11px] font-mono text-[#10B981] truncate">
                        {seg.commandHint}
                      </code>
                      <button
                        type="button"
                        onClick={() => onRunVerificationCommand(seg.commandHint!)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium bg-[#7C3AED]/20 hover:bg-[#7C3AED]/35 text-[#F4F4F5] shrink-0"
                      >
                        <Terminal className="w-3 h-3 text-[#8B5CF6]" />
                        <span>Insert CLI</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {!fullMentorUnlocked && (
        <div className="rounded-xl p-3.5 bg-[#1A1A23] border border-[#8B5CF6]/35 flex items-center justify-between gap-3">
          <div className="text-[11px] text-[#A1A1AA] leading-relaxed">
            Unlock <strong className="text-[#F4F4F5]">Mistake Alert</strong> &amp;{' '}
            <strong className="text-[#F4F4F5]">Verification Coach</strong> across all 150 labs.
          </div>
          <button
            type="button"
            onClick={() => onRequireSignIn('Full AI Voice Mentor requires a learner sign-in')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-[11px] font-semibold shrink-0"
          >
            <Unlock className="w-3 h-3" />
            <span>Sign In</span>
          </button>
        </div>
      )}
    </div>
  );
};
