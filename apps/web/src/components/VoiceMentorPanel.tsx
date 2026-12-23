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
      onRequireSignIn('AI Voice Mentor coaching on Labs 5–150 requires Sign In');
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
      <div className="rounded-xl p-4 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            {speechAvailable ? (
              <Volume2 className="w-4 h-4 text-[var(--ng-accent)]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#F59E0B]" />
            )}
            <span>AI Voice Mentor</span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-muted)]">
            {speechAvailable ? 'SpeechSynthesis' : 'Transcript Fallback'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!playing ? (
            <button
              type="button"
              onClick={() => handlePlay()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] text-[var(--ng-muted)] hover:text-[var(--ng-text)] disabled:opacity-40"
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
                    ? 'bg-[var(--ng-accent)]/20 border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-input-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {script.segments.map((seg) => {
          const locked = !fullMentorUnlocked && seg.requiresFullAccess;
          const isSpeaking = activeKey === seg.key;

          return (
            <div
              key={seg.key}
              className={`rounded-xl p-3.5 border transition-colors space-y-2 ${
                isSpeaking
                  ? 'bg-[var(--ng-accent)]/12 border-[var(--ng-accent)]'
                  : 'bg-[var(--ng-surface)] border-[var(--ng-border)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ng-text)]">{seg.label}</span>
                {locked ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRequireSignIn('Full AI Voice Mentor (Mistake Alerts & Verification) requires Sign In')
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--ng-accent)]/15 border border-[var(--ng-accent)]/45 text-[var(--ng-accent)] hover:opacity-80"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>Sign In</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handlePlay(seg.key)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--ng-soft-bg)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                  >
                    <Play className="w-2.5 h-2.5 text-[var(--ng-accent)]" />
                    <span>Speak</span>
                  </button>
                )}
              </div>

              {locked ? (
                <p className="text-[11px] text-[var(--ng-muted)] leading-relaxed">
                  Included with email sign-in: tailored mistake prevention and IOS verification guidance for this lab.
                </p>
              ) : (
                <>
                  <p className="text-xs text-[var(--ng-text)] leading-relaxed">{seg.text}</p>
                  {seg.commandHint && (
                    <div className="pt-1.5 border-t border-[var(--ng-border)] flex items-center justify-between gap-2">
                      <code className="text-[11px] font-mono text-[#10B981] truncate">
                        {seg.commandHint}
                      </code>
                      <button
                        type="button"
                        onClick={() => onRunVerificationCommand(seg.commandHint!)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium bg-[var(--ng-accent)]/15 hover:bg-[var(--ng-accent)]/25 text-[var(--ng-accent)] shrink-0"
                      >
                        <Terminal className="w-3 h-3" />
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
        <div className="rounded-xl p-3.5 bg-[var(--ng-elevated)] border border-[var(--ng-accent)]/35 flex items-center justify-between gap-3">
          <div className="text-[11px] text-[var(--ng-muted)] leading-relaxed">
            Unlock <strong className="text-[var(--ng-text)]">Mistake Alert</strong> &amp;{' '}
            <strong className="text-[var(--ng-text)]">Verification Coach</strong> across all 150 labs.
          </div>
          <button
            type="button"
            onClick={() => onRequireSignIn('Full AI Voice Mentor requires Sign In')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-[11px] font-semibold shrink-0"
          >
            <Unlock className="w-3 h-3" />
            <span>Sign In</span>
          </button>
        </div>
      )}
    </div>
  );
};
