import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateCatalogs } from '../../src/content/catalogs.ts';
import { checkBank } from '../../src/content/validate.ts';

/** The 20 seed questions from specs/001-content-system/plan.md "Seed Content Matrix". */
export const SEED_IDS = [
  'infra-compute-001', 'infra-compute-002', 'infra-compute-003', 'infra-network-001',
  'infra-network-002', 'infra-network-003', 'infra-app-001', 'infra-migration-001',
  'identity-auth-001', 'identity-auth-002', 'identity-governance-001', 'identity-governance-002',
  'identity-monitoring-001',
  'data-relational-001', 'data-relational-002', 'data-semi-001', 'data-unstructured-001',
  'bcdr-dr-001', 'bcdr-ha-001', 'bcdr-backup-001',
];

const { catalogs } = validateCatalogs(
  readFileSync('content/catalog/skills.json', 'utf8'),
  readFileSync('content/catalog/services.json', 'utf8'),
);
const files = (readdirSync('content/questions', { recursive: true }) as string[])
  .filter((f) => f.endsWith('.json'))
  .map((f) => {
    const path = `content/questions/${f.split('\\').join('/')}`;
    return { path, text: readFileSync(path, 'utf8') };
  });
const { report, questions } = checkBank(files, catalogs!);
const seeds = questions.map((q) => q.question).filter((q) => SEED_IDS.includes(q.id));
const count = (pred: (q: (typeof seeds)[number]) => boolean) => seeds.filter(pred).length;

describe('seed question bank', () => {
  it('passes validation', () => {
    expect(report.issues).toEqual([]);
  });

  it('contains all 20 seed questions', () => {
    expect(seeds.map((q) => q.id).sort()).toEqual([...SEED_IDS].sort());
  });

  it('is split 8 infra, 5 identity, 4 data, 3 bcdr (FR-023)', () => {
    expect({
      infra: count((q) => q.domain === 'infra'),
      identity: count((q) => q.domain === 'identity'),
      data: count((q) => q.domain === 'data'),
      bcdr: count((q) => q.domain === 'bcdr'),
    }).toEqual({ infra: 8, identity: 5, data: 4, bcdr: 3 });
  });

  it('has at least 3 multi questions and each difficulty at least 3 times (FR-025)', () => {
    expect(count((q) => q.type === 'multi')).toBeGreaterThanOrEqual(3);
    for (const d of [1, 2, 3]) expect(count((q) => q.difficulty === d)).toBeGreaterThanOrEqual(3);
  });

  it('gives every seed question Learn evidence (SC-003)', () => {
    expect(seeds.filter((q) => !q.evidence?.length).map((q) => q.id)).toEqual([]);
  });
});
