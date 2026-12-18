import { describe, expect, it } from 'vitest';
import { validateBank } from '../../src/content/validate.ts';
import { ISSUE_CODES, type IssueCode } from '../../src/content/issues.ts';
import { FIXTURES, loadFixture } from './load-fixture.ts';
import { validQuestion } from './helpers.ts';

const B = `${FIXTURES}/broken/questions`;

describe('validateBank on the valid fixture', () => {
  const { files, catalogs } = loadFixture('valid');
  const report = validateBank(files, catalogs, { today: new Date('2026-12-18T12:00:00Z') });

  it('reports no issues', () => {
    expect(report.issues).toEqual([]);
    expect(report.ok).toBe(true);
  });

  it('summarises totals, domains, types and unverified', () => {
    expect(report.summary).toEqual({
      total: 4,
      byDomain: { identity: 1, data: 1, bcdr: 1, infra: 1 },
      byType: { single: 3, multi: 1 },
      unverified: 3,
    });
  });
});

describe('validateBank on the broken fixture', () => {
  const { files, catalogs } = loadFixture('broken');
  const report = validateBank(files, catalogs, { today: new Date('2026-12-18T12:00:00Z') });
  const has = (code: IssueCode, file: string, field: string | null, message?: string) =>
    expect(report.issues).toContainEqual(
      expect.objectContaining({ code, file, field, ...(message ? { message: expect.stringContaining(message) } : {}) }),
    );

  it('fails', () => expect(report.ok).toBe(false));

  // One expectation per edge case; files may raise other codes too (e.g. a duplicate id also
  // trips other rules), so these check presence rather than exact counts.
  it.each<[string, IssueCode, string, string | null, string?]>([
    ['malformed JSON', 'PARSE_ERROR', 'infra/infra-broken-001.json', null],
    ['unknown field', 'SCHEMA', 'infra/infra-broken-002.json', 'explaination', 'unknown field'],
    ['file name ≠ id', 'FILENAME_MISMATCH', 'infra/infra-broken-003.json', 'id'],
    ['wrong folder', 'FOLDER_MISMATCH', 'data/infra-broken-004.json', 'domain'],
    ['id prefix ≠ domain', 'ID_DOMAIN_MISMATCH', 'data/infra-broken-005.json', 'id'],
    ['reserved type', 'UNSUPPORTED_TYPE', 'infra/infra-broken-006.json', 'type', 'case-study'],
    ['single with 2 answers', 'ANSWER_SHAPE', 'infra/infra-broken-007.json', 'answer', 'exactly 1'],
    ['multi with 1 answer', 'ANSWER_SHAPE', 'infra/infra-broken-008.json', 'answer', 'at least 2'],
    ['multi with every option correct', 'ANSWER_SHAPE', 'infra/infra-broken-009.json', 'answer', 'every option'],
    ['answer not an option', 'ANSWER_SHAPE', 'infra/infra-broken-010.json', 'answer[0]', '"e" is not an option id'],
    ['missing distractor note', 'DISTRACTOR_NOTES', 'infra/infra-broken-011.json', 'distractorNotes', '"c"'],
    ['note on a correct option', 'DISTRACTOR_NOTES', 'infra/infra-broken-012.json', 'distractorNotes.a', 'correct answer'],
    ['unknown skill', 'UNKNOWN_SKILL', 'infra/infra-broken-013.json', 'skill', 'not in the skills catalog'],
    ['skill from another domain', 'UNKNOWN_SKILL', 'infra/infra-broken-014.json', 'skill', 'belongs to domain "data"'],
    ['unknown service', 'UNKNOWN_SERVICE', 'infra/infra-broken-015.json', 'services[1]', 'azure-mainframe'],
    ['http ref', 'SCHEMA', 'infra/infra-broken-016.json', 'refs[0]', 'learn.microsoft.com'],
    ['non-Learn ref', 'SCHEMA', 'infra/infra-broken-017.json', 'refs[0]', 'learn.microsoft.com'],
    ['verified without evidence', 'VERIFICATION', 'infra/infra-broken-018.json', 'evidence'],
    ['verified without date', 'VERIFICATION', 'infra/infra-broken-019.json', 'verifiedAt'],
    ['date while unverified', 'VERIFICATION', 'infra/infra-broken-020.json', 'verifiedAt'],
    ['evidence URL not in refs', 'VERIFICATION', 'infra/infra-broken-021.json', 'evidence[0].url', 'refs'],
    ['duplicate id', 'DUPLICATE_ID', 'infra/extra/infra-broken-022.json', 'id', 'infra-broken-022'],
    ['duplicate content', 'DUPLICATE_CONTENT', 'infra/infra-broken-023.json', 'scenario'],
  ])('reports %s', (_name, code, file, field, message) => has(code, `${B}/${file}`, field, message));

  it('lists both files of a duplicate pair', () => {
    const dupe = report.issues.find((i) => i.code === 'DUPLICATE_ID')!;
    expect([dupe.file, ...dupe.related].sort()).toEqual([
      `${B}/infra/extra/infra-broken-022.json`,
      `${B}/infra/infra-broken-022.json`,
    ]);
    const content = report.issues.find((i) => i.code === 'DUPLICATE_CONTENT')!;
    expect(content.related).toEqual([`${B}/infra/infra-broken-024.json`]);
  });

  it('reports every broken file in one run', () => {
    const filesWithIssues = new Set(report.issues.map((i) => i.file));
    // 25 files; the second file of each duplicate pair appears only in "related", so 23 carry issues.
    expect(filesWithIssues.size).toBe(23);
  });

  it('covers every issue code except EMPTY_BANK and CATALOG', () => {
    const seen = new Set(report.issues.map((i) => i.code));
    const expected = ISSUE_CODES.filter((c) => c !== 'EMPTY_BANK' && c !== 'CATALOG');
    expect([...seen].sort()).toEqual([...expected].sort());
  });
});

describe('validateBank edge cases', () => {
  const { catalogs } = loadFixture('valid');
  const file = (q: Record<string, unknown>) => [
    { path: `content/questions/${q.domain}/${q.id}.json`, text: JSON.stringify(q) },
  ];

  it('reports EMPTY_BANK for the empty fixture', () => {
    const { files } = loadFixture('empty');
    const report = validateBank(files, catalogs);
    expect(report.issues).toEqual([expect.objectContaining({ code: 'EMPTY_BANK', file: null })]);
  });

  it('accepts verifiedAt one day after today (UTC) and rejects two days after', () => {
    const today = new Date('2026-12-18T23:30:00Z');
    const q = (date: string) =>
      validQuestion({
        verified: true,
        verifiedAt: date,
        evidence: [{ url: 'https://learn.microsoft.com/azure/container-apps/overview', quote: 'Azure Container Apps is a serverless platform.' }],
      });
    expect(validateBank(file(q('2026-12-19')), catalogs, { today }).issues).toEqual([]);
    expect(validateBank(file(q('2026-12-20')), catalogs, { today }).issues).toContainEqual(
      expect.objectContaining({ code: 'VERIFICATION', field: 'verifiedAt' }),
    );
  });
});
