import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Languages,
  Lock,
  Pause,
  Play,
  Send,
  Sparkles,
  Square,
  Terminal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LabDefinition, LabFault } from '@netgit/engine';
import { AuthSession, canAccessFullVoiceMentor, canAccessLabWithTrial } from '../auth/trialGate';
import {
  TutorChatMessage,
  TutorLanguagePref,
  askAiTutor,
} from '../voice/aiTutor';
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
  const [tutorLanguage, setTutorLanguage] = useState<TutorLanguagePref>('auto');
  const [tutorInput, setTutorInput] = useState('');
  const [tutorBusy, setTutorBusy] = useState(false);
  const [tutorMessages, setTutorMessages] = useState<TutorChatMessage[]>([]);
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
    setTutorMessages([]);
    return () => {
      stopSpeechPlayback();
    };
  }, [lab.id, activeFault?.id]);

  const handleAskTutor = async (overrideQuestion?: string) => {
    const raw = (overrideQuestion ?? tutorInput).trim();
    if (!raw || tutorBusy) return;
    if (!labTrialAllowed) {
      onRequireSignIn('AI Tutor coaching on Labs 5–150 requires Sign In');
      return;
    }

    const userMsg: TutorChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: raw,
      language: tutorLanguage === 'ml' ? 'ml' : 'en',
    };
    const nextHistory = [...tutorMessages, userMsg];
    setTutorMessages(nextHistory);
    if (!overrideQuestion) {
      setTutorInput('');
    }
    setTutorBusy(true);

    try {
      const result = await askAiTutor({
        question: raw,
        lab,
        activeFault,
        preferredLanguage: tutorLanguage,
        history: nextHistory,
      });
      setTutorMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: result.reply,
          language: result.language,
          mode: result.mode,
        },
      ]);
    } finally {
      setTutorBusy(false);
    }
  };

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

      {/* Bilingual AI Tutor Q&A (English & Malayalam) */}
      <div className="rounded-xl p-3.5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span className="text-xs font-semibold text-[var(--ng-text)]">
              AI Networking Tutor
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-muted)]">
              <Languages className="w-2.5 h-2.5" />
              EN / മലയാളം
            </span>
          </div>

          <div className="inline-flex items-center rounded-md border border-[var(--ng-border)] bg-[var(--ng-bg)] p-0.5">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'en', label: 'EN' },
                { id: 'ml', label: 'മലയാളം' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTutorLanguage(opt.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                  tutorLanguage === opt.id
                    ? 'bg-[var(--ng-accent)] text-white'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            'Why is connectivity failing here?',
            'Which show command verifies this?',
            'ഈ ലാബ് മലയാളത്തിൽ വിശദീകരിക്കാമോ?',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void handleAskTutor(prompt)}
              disabled={tutorBusy}
              className="text-[10px] px-2 py-1 rounded-md bg-[var(--ng-soft-bg)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)] transition-colors disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {tutorMessages.length > 0 && (
          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {tutorMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg p-2.5 text-xs leading-relaxed border ${
                  msg.role === 'user'
                    ? 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-elevated)] border-[var(--ng-accent)]/30 text-[var(--ng-text)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-semibold text-[var(--ng-muted)]">
                    {msg.role === 'user'
                      ? 'You'
                      : `Tutor · ${msg.language === 'ml' ? 'മലയാളം' : 'English'}`}
                  </span>
                  {msg.role === 'assistant' && msg.mode && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-muted)]">
                      {msg.mode === 'cloud' ? 'Cloud AI' : 'Built-in'}
                    </span>
                  )}
                </div>
                <div className="whitespace-pre-wrap space-y-1">
                  {msg.content.split(/(`[^`]+`)/g).map((part, idx) =>
                    part.startsWith('`') && part.endsWith('`') ? (
                      <code
                        key={idx}
                        className="font-mono text-[11px] px-1 py-0.5 rounded bg-[var(--ng-soft-bg)] border border-[var(--ng-border)] text-[var(--ng-accent)]"
                      >
                        {part.slice(1, -1)}
                      </code>
                    ) : (
                      <span key={idx}>{part}</span>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAskTutor();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={tutorInput}
            onChange={(e) => setTutorInput(e.target.value)}
            placeholder={
              tutorLanguage === 'ml'
                ? 'ഇംഗ്ലീഷിലോ മലയാളത്തിലോ ചോദിക്കൂ...'
                : 'Ask in English or മലയാളം...'
            }
            className="flex-1 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--ng-bg)] border border-[var(--ng-border)] text-[var(--ng-text)] placeholder:text-[var(--ng-muted)] focus:outline-none focus:border-[var(--ng-accent)]"
          />
          <button
            type="submit"
            disabled={tutorBusy || !tutorInput.trim()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-semibold disabled:opacity-50"
          >
            <Send className="w-3 h-3" />
            <span>{tutorBusy ? '...' : 'Ask'}</span>
          </button>
        </form>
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
