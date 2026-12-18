import { describe, expect, it } from 'vitest';
import { QuestionSchema } from '../../src/content/schema.ts';
import { fromZod } from '../../src/content/issues.ts';
import { validQuestion } from './helpers.ts';

function fields(input: unknown): string[] {
  const r = QuestionSchema.safeParse(input, { reportInput: true });
  return r.success ? [] : fromZod(r.error, 'SCHEMA', 'f.json').map((i) => i.field ?? '');
}

describe('QuestionSchema', () => {
  it('accepts a valid question', () => {
    expect(fields(validQuestion())).toEqual([]);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ['bad id pattern', { id: 'Infra_compute_1' }, 'id'],
    ['unknown domain', { domain: 'security' }, 'domain'],
    ['skill not kebab-case', { skill: 'Recommend X' }, 'skill'],
    ['unknown type', { type: 'essay' }, 'type'],
    ['empty scenario', { scenario: '' }, 'scenario'],
    ['question with trailing space', { question: 'Which one? ' }, 'question'],
    ['too few options', { options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }, 'options'],
    ['option id not a–f', { options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'z', text: 'Z' }] }, 'options[2].id'],
    ['duplicate option id', { options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'b', text: 'C' }] }, 'options[2].id'],
    ['empty option text', { options: [{ id: 'a', text: 'A' }, { id: 'b', text: '' }, { id: 'c', text: 'C' }] }, 'options[1].text'],
    ['empty explanation', { explanation: '' }, 'explanation'],
    ['blank distractor note', { distractorNotes: { a: ' ', c: 'ok' } }, 'distractorNotes.a'],
    ['no services', { services: [] }, 'services'],
    ['duplicate service', { services: ['aks', 'aks'] }, 'services[1]'],
    ['no refs', { refs: [] }, 'refs'],
    ['non-Learn ref', { refs: ['https://example.com/page'] }, 'refs[0]'],
    ['http ref', { refs: ['http://learn.microsoft.com/azure'] }, 'refs[0]'],
    ['difficulty 4', { difficulty: 4 }, 'difficulty'],
    ['verified not boolean', { verified: 'yes' }, 'verified'],
    ['impossible date', { verifiedAt: '2026-02-30' }, 'verifiedAt'],
    ['quote too short', { evidence: [{ url: 'https://learn.microsoft.com/azure/container-apps/overview', quote: 'short' }] }, 'evidence[0].quote'],
  ])('rejects %s', (_name, override, field) => {
    expect(fields(validQuestion(override))).toContain(field);
  });

  it('rejects a missing field with "is required"', () => {
    const q = validQuestion();
    delete q.explanation;
    const r = QuestionSchema.safeParse(q, { reportInput: true });
    expect(r.success).toBe(false);
    const issues = fromZod(r.error!, 'SCHEMA', 'f.json');
    expect(issues).toContainEqual(expect.objectContaining({ field: 'explanation', message: 'is required' }));
  });

  it('rejects an unknown field', () => {
    const issues = fromZod(QuestionSchema.safeParse(validQuestion({ explaination: 'typo' } as never)).error!, 'SCHEMA', 'f.json');
    expect(issues).toContainEqual(expect.objectContaining({ field: 'explaination', message: 'unknown field "explaination"' }));
  });
});
