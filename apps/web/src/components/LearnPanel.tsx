import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { ModuleLesson } from '@netgit/labs';
import { renderInlineCode } from '../utils/inlineCode';

interface LearnPanelProps {
  lesson: ModuleLesson;
  solvedQuestionIds: string[];
  onSolveQuestion: (questionId: string) => void;
  onStartModuleLabs: () => void;
}

export const LearnPanel: React.FC<LearnPanelProps> = ({
  lesson,
  solvedQuestionIds,
  onSolveQuestion,
  onStartModuleLabs,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedState, setCheckedState] = useState<Record<string, boolean>>({});

  const solvedInLesson = lesson.questions.filter((q) => solvedQuestionIds.includes(q.id)).length;

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Module Lesson Header */}
        <div className="rounded-xl p-5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--ng-accent-soft)] border border-[var(--ng-accent)] text-[var(--ng-accent)]">
                {lesson.track}
              </span>
              <span className="text-xs font-mono text-[var(--ng-text-muted)]">
                ~{lesson.estimatedMinutes} min read · Knowledge Checks: {solvedInLesson}/
                {lesson.questions.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onStartModuleLabs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white transition-colors"
            >
              <span>Open Module {lesson.module} Labs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <h1 className="text-lg font-semibold text-[var(--ng-text)] tracking-tight">{lesson.title}</h1>
          <p className="text-xs sm:text-sm text-[var(--ng-text-muted)] leading-relaxed">{lesson.overview}</p>
        </div>

        {/* Scannable Lesson Cards */}
        <div className="space-y-4">
          {lesson.sections.map((sec, idx) => (
            <article
              key={idx}
              className="rounded-xl p-4 sm:p-5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-3"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--ng-accent)] shrink-0" />
                <h2 className="text-sm font-semibold text-[var(--ng-text)]">{sec.heading}</h2>
              </div>

              <p className="text-xs sm:text-sm text-[var(--ng-text)] leading-relaxed">
                {renderInlineCode(sec.summary)}
              </p>

              {sec.bullets && (
                <ul className="space-y-1.5 text-xs text-[var(--ng-text-muted)]">
                  {sec.bullets.map((b, bi) => (
                    <li key={bi} className="flex items-start gap-2 leading-relaxed">
                      <span className="font-mono text-[var(--ng-accent)] mt-0.5">•</span>
                      <span>{renderInlineCode(b)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sec.table && (
                <div className="overflow-x-auto rounded-lg border border-[var(--ng-border)]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[var(--ng-surface-elevated)] border-b border-[var(--ng-border)]">
                        {sec.table.headers.map((h) => (
                          <th key={h} className="px-3 py-2 font-semibold text-[var(--ng-text)]">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ng-border)]">
                      {sec.table.rows.map((row, ri) => (
                        <tr key={ri} className="bg-[var(--ng-surface)]">
                          {row.map((cell, ci) => (
                            <td
                              key={ci}
                              className={`px-3 py-2 ${
                                ci === 0
                                  ? 'font-mono text-[var(--ng-accent)] font-medium'
                                  : 'text-[var(--ng-text-muted)]'
                              }`}
                            >
                              {renderInlineCode(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sec.callout && (
                <div className="rounded-lg px-3 py-2 bg-[#F59E0B]/10 border border-[#F59E0B]/25 text-xs text-[#F59E0B]">
                  {renderInlineCode(sec.callout)}
                </div>
              )}
            </article>
          ))}
        </div>

        {/* TryHackMe-Style Knowledge Checks */}
        <section className="rounded-xl p-4 sm:p-5 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[var(--ng-accent)]" />
              <h2 className="text-sm font-semibold text-[var(--ng-text)]">
                Knowledge Check ({solvedInLesson}/{lesson.questions.length} verified)
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            {lesson.questions.map((q, qi) => {
              const picked = selectedAnswers[q.id];
              const isChecked = Boolean(checkedState[q.id]);
              const isAlreadySolved = solvedQuestionIds.includes(q.id);
              const isCorrect = (isChecked && picked === q.correctIndex) || isAlreadySolved;

              return (
                <div
                  key={q.id}
                  className="rounded-lg p-3.5 bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-medium text-[var(--ng-text)] leading-relaxed">
                      <span className="font-mono text-[var(--ng-accent)] mr-1.5">Q{qi + 1}.</span>
                      {renderInlineCode(q.prompt)}
                    </div>
                    {isAlreadySolved && (
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {q.options.map((opt, oi) => {
                      const active = picked === oi;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => {
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oi }));
                            setCheckedState((prev) => ({ ...prev, [q.id]: false }));
                          }}
                          className={`text-left px-3 py-2 rounded-md text-xs border transition-colors ${
                            active
                              ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                              : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                          }`}
                        >
                          <span className="font-mono text-[10px] mr-1.5 text-[var(--ng-text-muted)]">
                            {String.fromCharCode(65 + oi)}.
                          </span>
                          {renderInlineCode(opt)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={picked === undefined}
                      onClick={() => {
                        setCheckedState((prev) => ({ ...prev, [q.id]: true }));
                        if (picked === q.correctIndex) {
                          onSolveQuestion(q.id);
                        }
                      }}
                      className="px-3 py-1 rounded-md text-xs font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] disabled:opacity-40 text-white"
                    >
                      Check Answer
                    </button>

                    {(isChecked || isAlreadySolved) && (
                      <div
                        className={`flex items-center gap-1.5 text-xs ${
                          isCorrect ? 'text-[#10B981]' : 'text-[#EF4444]'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {isCorrect
                            ? renderInlineCode(q.explanation)
                            : 'Incorrect — review the lesson above and retry.'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Transition to Labs */}
        <div className="flex justify-end pb-4">
          <button
            type="button"
            onClick={onStartModuleLabs}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-white"
          >
            <span>Start Hands-On Labs in {lesson.title}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
