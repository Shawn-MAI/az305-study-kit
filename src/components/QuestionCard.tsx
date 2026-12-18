import { useId, useState } from 'react';
import type { Question } from '../content/schema.ts';

interface Props {
  question: Question;
  skillTitle: string;
}

/** One question: scenario and options, with the answer hidden until revealed (FR-028, FR-029). */
export function QuestionCard({ question, skillTitle }: Props) {
  const [revealed, setRevealed] = useState(false);
  const answerId = useId();
  const correct = new Set(question.answer);

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby={`${answerId}-title`}>
      <header className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span id={`${answerId}-title`} className="font-mono">
          {question.id}
        </span>
        <span aria-hidden="true">·</span>
        <span>{question.type === 'multi' ? 'Choose all that apply' : 'Choose one'}</span>
        <span aria-hidden="true">·</span>
        <span>Difficulty {question.difficulty}/3</span>
        {!question.verified && (
          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">Unverified</span>
        )}
      </header>

      <p className="mb-2 text-xs font-medium text-sky-700">{skillTitle}</p>
      <p className="mb-3 break-words leading-relaxed">{question.scenario}</p>
      <p className="mb-3 break-words font-semibold">{question.question}</p>

      <ol className="mb-4 space-y-2">
        {question.options.map((option) => {
          const isCorrect = correct.has(option.id);
          const tone = !revealed
            ? 'border-slate-200'
            : isCorrect
              ? 'border-emerald-500 bg-emerald-50'
              : 'border-slate-200 bg-slate-50';
          return (
            <li key={option.id} className={`rounded border px-3 py-2 ${tone}`}>
              <div className="flex gap-2">
                <span className="font-mono font-semibold uppercase">{option.id}.</span>
                <span className="min-w-0 break-words">
                  {option.text}
                  {revealed && isCorrect && <span className="ml-2 text-sm font-semibold text-emerald-700">✓ Correct</span>}
                </span>
              </div>
              {revealed && !isCorrect && question.distractorNotes[option.id] && (
                <p className="mt-1 break-words pl-6 text-sm text-slate-600">{question.distractorNotes[option.id]}</p>
              )}
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        aria-expanded={revealed}
        aria-controls={answerId}
        onClick={() => setRevealed((r) => !r)}
      >
        {revealed ? 'Hide answer' : 'Show answer'}
      </button>

      {revealed && (
        <section id={answerId} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
          <div>
            <h4 className="mb-1 text-sm font-semibold">Why</h4>
            <p className="break-words leading-relaxed">{question.explanation}</p>
          </div>
          <div>
            <h4 className="mb-1 text-sm font-semibold">Microsoft Learn</h4>
            <ul className="space-y-1 text-sm">
              {question.refs.map((ref) => (
                <li key={ref} className="break-all">
                  <a className="text-sky-700 underline" href={ref} target="_blank" rel="noopener noreferrer">
                    {ref.replace('https://learn.microsoft.com/', '')}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
