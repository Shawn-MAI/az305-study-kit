// Text formatting for validation reports (contracts/cli.md "Text output"). Shared by the CLI and the app.
import type { Summary, ValidationIssue, ValidationReport } from './issues.ts';
import { DOMAIN_IDS } from './schema.ts';

export interface IssueGroup {
  /** File path, or "General" for issues with no file. */
  heading: string;
  issues: ValidationIssue[];
}

/** Issues grouped by file in path order; file-less issues first under "General". */
export function groupIssues(issues: ValidationIssue[]): IssueGroup[] {
  const general = issues.filter((i) => i.file === null);
  const byFile = new Map<string, ValidationIssue[]>();
  for (const i of issues) {
    if (i.file !== null) byFile.set(i.file, [...(byFile.get(i.file) ?? []), i]);
  }
  const groups = [...byFile.keys()].sort().map((file) => ({ heading: file, issues: byFile.get(file)! }));
  return general.length > 0 ? [{ heading: 'General', issues: general }, ...groups] : groups;
}

export function formatIssueLine(i: ValidationIssue): string {
  return ['  ' + i.code, i.field, i.message].filter(Boolean).join('  ');
}

export function formatSummary(summary: Summary): string {
  const domains = ['infra', 'identity', 'data', 'bcdr'] as const satisfies readonly (typeof DOMAIN_IDS)[number][];
  return [
    `✓ ${summary.total} questions valid`,
    `  ${domains.map((d) => `${d} ${summary.byDomain[d]}`).join(' · ')}`,
    `  single ${summary.byType.single} · multi ${summary.byType.multi}`,
    `  unverified ${summary.unverified}`,
  ].join('\n');
}

export function formatIssues(issues: ValidationIssue[], filesChecked: number): string {
  const groups = groupIssues(issues);
  const blocks = groups.map((g) => [g.heading, ...g.issues.map(formatIssueLine)].join('\n'));
  const fileCount = groups.filter((g) => g.heading !== 'General').length;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${blocks.join('\n\n')}\n\n✗ ${plural(issues.length, 'issue')} in ${plural(fileCount, 'file')} (${plural(filesChecked, 'file')} checked)`;
}

/** The summary when the report is ok, otherwise the issue list. */
export function formatReport(report: ValidationReport, filesChecked: number): string {
  return report.ok ? formatSummary(report.summary) : formatIssues(report.issues, filesChecked);
}
