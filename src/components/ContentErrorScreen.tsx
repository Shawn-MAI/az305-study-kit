import type { ValidationReport } from '../content/issues.ts';
import { groupIssues } from '../content/report.ts';

interface Props {
  report: ValidationReport;
  filesChecked: number;
}

/** Shown instead of the question list when content is invalid (FR-031). */
export function ContentErrorScreen({ report, filesChecked }: Props) {
  const groups = groupIssues(report.issues);
  return (
    <main className="mx-auto max-w-3xl p-4">
      <h1 className="mb-2 text-xl font-bold text-red-700">Content has errors</h1>
      <p className="mb-4 text-sm text-slate-600">
        {report.issues.length} issue{report.issues.length === 1 ? '' : 's'} in {filesChecked} file
        {filesChecked === 1 ? '' : 's'} checked. Fix them and run <code>npm run validate:content</code>.
      </p>
      <div className="space-y-4">
        {groups.map((group) => (
          <section key={group.heading} className="rounded border border-red-200 bg-white p-3">
            <h2 className="mb-2 break-all font-mono text-sm font-semibold">{group.heading}</h2>
            <ul className="space-y-1 text-sm">
              {group.issues.map((issue, i) => (
                <li key={i} className="break-words">
                  <span className="font-mono text-red-700">{issue.code}</span>
                  {issue.field && <span className="font-mono text-slate-500"> {issue.field}</span>}
                  <span> — {issue.message}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
