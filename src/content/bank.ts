// App-side loader: bundles the content files at build time and runs them through the same
// validation as the CLI (research.md R4, FR-031). Invalid content is never returned as questions.
import skillsText from '../../content/catalog/skills.json?raw';
import servicesText from '../../content/catalog/services.json?raw';
import { validateCatalogs, type Catalogs } from './catalogs.ts';
import type { ValidationReport } from './issues.ts';
import type { Domain, DomainId, Question } from './schema.ts';
import { checkBank } from './validate.ts';

const questionFiles = import.meta.glob<string>('/content/questions/**/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Display order: by exam weight, highest first. */
export const DOMAIN_ORDER: DomainId[] = ['infra', 'identity', 'data', 'bcdr'];

export interface DomainSection {
  domain: Domain;
  questions: Question[];
}

export type Bank =
  | { ok: true; sections: DomainSection[]; total: number; catalogs: Catalogs }
  | { ok: false; report: ValidationReport; filesChecked: number };

export function loadBank(): Bank {
  const files = Object.entries(questionFiles).map(([path, text]) => ({ path: path.replace(/^\//, ''), text }));
  const { catalogs, issues } = validateCatalogs(skillsText, servicesText);
  if (!catalogs) {
    return {
      ok: false,
      filesChecked: files.length,
      report: {
        ok: false,
        issues,
        summary: { total: 0, byDomain: { identity: 0, data: 0, bcdr: 0, infra: 0 }, byType: { single: 0, multi: 0 }, unverified: 0 },
      },
    };
  }
  const { report, questions } = checkBank(files, catalogs);
  if (!report.ok) return { ok: false, report, filesChecked: files.length };

  const sections = DOMAIN_ORDER.map((id) => ({
    domain: catalogs.domains.get(id)!,
    questions: questions
      .map((q) => q.question)
      .filter((q) => q.domain === id)
      .sort((a, b) => a.id.localeCompare(b.id)),
  }));
  return { ok: true, sections, total: questions.length, catalogs };
}
