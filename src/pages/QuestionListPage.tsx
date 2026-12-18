import type { DomainSection } from '../content/bank.ts';
import type { Catalogs } from '../content/catalogs.ts';
import { QuestionCard } from '../components/QuestionCard.tsx';

interface Props {
  sections: DomainSection[];
  total: number;
  catalogs: Catalogs;
}

/** Read-only question list grouped by domain (FR-027). Nothing is recorded (FR-032). */
export function QuestionListPage({ sections, total, catalogs }: Props) {
  return (
    <main className="mx-auto max-w-3xl p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">AZ-305 question bank</h1>
        <p className="text-sm text-slate-600">
          {total} questions · read-only preview
        </p>
        <nav aria-label="Domains" className="mt-3 flex flex-wrap gap-2 text-sm">
          {sections.map(({ domain, questions }) => (
            <a key={domain.id} href={`#${domain.id}`} className="rounded-full border border-slate-300 bg-white px-3 py-1 hover:bg-slate-100">
              {domain.id} ({questions.length})
            </a>
          ))}
        </nav>
      </header>

      {sections.map(({ domain, questions }) => (
        <section key={domain.id} id={domain.id} aria-labelledby={`${domain.id}-heading`} className="mb-10 scroll-mt-4">
          <h2 id={`${domain.id}-heading`} className="text-lg font-bold">
            {domain.title}
          </h2>
          <p className="mb-4 text-sm text-slate-600">
            {domain.weight.min}–{domain.weight.max}% of the exam · {questions.length} question
            {questions.length === 1 ? '' : 's'}
          </p>
          <div className="space-y-4">
            {questions.map((q) => (
              <QuestionCard key={q.id} question={q} skillTitle={catalogs.skills.get(q.skill)?.title ?? q.skill} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
