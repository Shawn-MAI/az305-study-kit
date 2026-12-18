// validateBank(): checks every question file against the schema, the catalogs and the
// cross-field rules in data-model.md, and detects duplicates. Pure: no fs, no console, no throws.
import type { Catalogs } from './catalogs.ts';
import { fromZod, issue, type Summary, type ValidationIssue, type ValidationReport } from './issues.ts';
import { duplicateKey, normalizeLearnUrl } from './normalize.ts';
import { DOMAIN_IDS, QUESTION_TYPES, QuestionSchema, type Question, type QuestionType } from './schema.ts';

export interface ContentFile {
  /** Repo-relative path with forward slashes. */
  path: string;
  text: string;
}

export interface ValidateOptions {
  /** "Now" for the verifiedAt check; defaults to the current time. */
  today?: Date;
}

export interface CheckedQuestion {
  path: string;
  question: Question;
}

const isSupportedType = (t: string): t is QuestionType => (QUESTION_TYPES as readonly string[]).includes(t);

function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

/** The folder directly under the last "questions/" segment, or null when the file sits in questions/ itself. */
function domainFolder(path: string): string | null {
  const parts = path.split('/');
  const q = parts.lastIndexOf('questions');
  return q >= 0 && parts.length - q > 2 ? parts[q + 1]! : null;
}

/** Latest allowed verifiedAt: tomorrow's UTC date, so an author ahead of UTC is not rejected. */
function latestVerifiedAt(today: Date): string {
  return new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function checkQuestion(path: string, q: Question, catalogs: Catalogs, maxDate: string): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const add = (code: ValidationIssue['code'], field: string | null, message: string) =>
    out.push(issue(code, path, field, message));

  // Identity and location (Question.id, Question.domain)
  const fileName = basename(path);
  if (fileName !== `${q.id}.json`) {
    add('FILENAME_MISMATCH', 'id', `id "${q.id}" does not match the file name "${fileName}" (expected "${q.id}.json")`);
  }
  const folder = domainFolder(path);
  if (folder !== q.domain) {
    add(
      'FOLDER_MISMATCH',
      'domain',
      `a "${q.domain}" question must be in questions/${q.domain}/, not ${folder ? `questions/${folder}/` : 'questions/'}`,
    );
  }
  const prefix = q.id.split('-')[0];
  if (prefix !== q.domain) {
    add('ID_DOMAIN_MISMATCH', 'id', `id starts with "${prefix}-" but domain is "${q.domain}"`);
  }

  // Type (Question.type)
  if (!isSupportedType(q.type)) {
    add('UNSUPPORTED_TYPE', 'type', `type "${q.type}" is planned for a later feature and not yet supported; use "single" or "multi"`);
  }

  // Catalog lookups (Question.skill, Question.services)
  const skill = catalogs.skills.get(q.skill);
  if (!skill) {
    add('UNKNOWN_SKILL', 'skill', `"${q.skill}" is not in the skills catalog`);
  } else if (skill.domain !== q.domain) {
    add('UNKNOWN_SKILL', 'skill', `"${q.skill}" belongs to domain "${skill.domain}", not "${q.domain}"`);
  }
  q.services.forEach((s, i) => {
    if (!catalogs.services.has(s)) add('UNKNOWN_SERVICE', `services[${i}]`, `"${s}" is not in the services catalog`);
  });

  // Answer shape (Question.answer, Question.type)
  const optionIds = q.options.map((o) => o.id);
  const seen = new Set<string>();
  q.answer.forEach((a, i) => {
    if (seen.has(a)) add('ANSWER_SHAPE', `answer[${i}]`, `"${a}" is listed more than once`);
    else if (!optionIds.includes(a)) {
      add('ANSWER_SHAPE', `answer[${i}]`, `"${a}" is not an option id (options are ${optionIds.join(', ')})`);
    }
    seen.add(a);
  });
  const correct = new Set(q.answer.filter((a) => optionIds.includes(a)));
  if (q.type === 'single' && q.answer.length !== 1) {
    add('ANSWER_SHAPE', 'answer', `a single-answer question needs exactly 1 answer, found ${q.answer.length}`);
  }
  if (q.type === 'multi') {
    if (q.answer.length < 2) {
      add('ANSWER_SHAPE', 'answer', `a multiple-answer question needs at least 2 answers, found ${q.answer.length}`);
    } else if (correct.size >= optionIds.length) {
      add('ANSWER_SHAPE', 'answer', 'a multiple-answer question cannot mark every option correct');
    }
  }

  // Distractor notes (Question.distractorNotes)
  for (const id of optionIds) {
    if (!correct.has(id) && !(id in q.distractorNotes)) {
      add('DISTRACTOR_NOTES', 'distractorNotes', `missing note for wrong option "${id}"`);
    }
  }
  for (const key of Object.keys(q.distractorNotes)) {
    if (!optionIds.includes(key)) {
      add('DISTRACTOR_NOTES', `distractorNotes.${key}`, `note for "${key}", which is not an option`);
    } else if (correct.has(key)) {
      add('DISTRACTOR_NOTES', `distractorNotes.${key}`, `note for "${key}", which is a correct answer; notes are only for wrong options`);
    }
  }

  // Verification (Question.verified, Question.verifiedAt, Question.evidence, Evidence.url)
  if (q.verified) {
    if (!q.verifiedAt) add('VERIFICATION', 'verifiedAt', 'a verified question needs verifiedAt (YYYY-MM-DD)');
    if (!q.evidence || q.evidence.length === 0) {
      add('VERIFICATION', 'evidence', 'a verified question needs at least one evidence quote from its Learn references');
    }
  } else if (q.verifiedAt) {
    add('VERIFICATION', 'verifiedAt', 'must be omitted while verified is false');
  }
  if (q.verifiedAt && q.verifiedAt > maxDate) {
    add('VERIFICATION', 'verifiedAt', `${q.verifiedAt} is in the future (latest allowed is ${maxDate})`);
  }
  const refs = new Set(q.refs.map(normalizeLearnUrl));
  q.evidence?.forEach((e, i) => {
    if (!refs.has(normalizeLearnUrl(e.url))) {
      add('VERIFICATION', `evidence[${i}].url`, `"${e.url}" is not one of this question's refs`);
    }
  });

  return out;
}

function duplicates(
  groups: Map<string, string[]>,
  code: 'DUPLICATE_ID' | 'DUPLICATE_CONTENT',
  field: string,
  describe: (key: string, others: string[]) => string,
): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  for (const [key, paths] of groups) {
    if (paths.length < 2) continue;
    const [first, ...others] = paths;
    out.push(issue(code, first!, field, describe(key, others), others));
  }
  return out;
}

/** Full check; also returns the questions that passed the schema (the app needs them). */
export function checkBank(
  files: ContentFile[],
  catalogs: Catalogs,
  options: ValidateOptions = {},
): { report: ValidationReport; questions: CheckedQuestion[] } {
  const issues: ValidationIssue[] = [];
  const questions: CheckedQuestion[] = [];
  const maxDate = latestVerifiedAt(options.today ?? new Date());
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  if (sorted.length === 0) {
    issues.push(issue('EMPTY_BANK', null, null, 'no question files found; check the content folder path'));
  }

  for (const { path, text } of sorted) {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch (err) {
      issues.push(issue('PARSE_ERROR', path, null, `not valid JSON: ${(err as Error).message}`));
      continue;
    }
    const parsed = QuestionSchema.safeParse(raw, { reportInput: true });
    if (!parsed.success) {
      issues.push(...fromZod(parsed.error, 'SCHEMA', path));
      continue;
    }
    issues.push(...checkQuestion(path, parsed.data, catalogs, maxDate));
    questions.push({ path, question: parsed.data });
  }

  const byId = new Map<string, string[]>();
  const byContent = new Map<string, string[]>();
  for (const { path, question } of questions) {
    byId.set(question.id, [...(byId.get(question.id) ?? []), path]);
    const key = duplicateKey(question.scenario, question.question);
    byContent.set(key, [...(byContent.get(key) ?? []), path]);
  }
  issues.push(
    ...duplicates(byId, 'DUPLICATE_ID', 'id', (id, others) => `"${id}" is also used by ${others.join(', ')}`),
    ...duplicates(
      byContent,
      'DUPLICATE_CONTENT',
      'scenario',
      (_key, others) => `same scenario and question as ${others.join(', ')} (ignoring case, spacing and punctuation)`,
    ),
  );

  const summary: Summary = {
    total: questions.length,
    byDomain: Object.fromEntries(DOMAIN_IDS.map((d) => [d, 0])) as Summary['byDomain'],
    byType: Object.fromEntries(QUESTION_TYPES.map((t) => [t, 0])) as Summary['byType'],
    unverified: 0,
  };
  for (const { question } of questions) {
    summary.byDomain[question.domain] += 1;
    if (isSupportedType(question.type)) summary.byType[question.type] += 1;
    if (!question.verified) summary.unverified += 1;
  }

  return { report: { ok: issues.length === 0, issues, summary }, questions };
}

export function validateBank(files: ContentFile[], catalogs: Catalogs, options: ValidateOptions = {}): ValidationReport {
  return checkBank(files, catalogs, options).report;
}
