// Validation issue and report types (data-model.md ValidationIssue, ValidationReport).
import type { z } from 'zod';
import type { DomainId, QuestionType } from './schema.ts';

export const ISSUE_CODES = [
  'EMPTY_BANK',
  'PARSE_ERROR',
  'SCHEMA',
  'UNSUPPORTED_TYPE',
  'FILENAME_MISMATCH',
  'ID_DOMAIN_MISMATCH',
  'FOLDER_MISMATCH',
  'UNKNOWN_SKILL',
  'UNKNOWN_SERVICE',
  'ANSWER_SHAPE',
  'DISTRACTOR_NOTES',
  'VERIFICATION',
  'DUPLICATE_ID',
  'DUPLICATE_CONTENT',
  'CATALOG',
] as const;

export type IssueCode = (typeof ISSUE_CODES)[number];

export interface ValidationIssue {
  code: IssueCode;
  /** Repo-relative path with forward slashes; null for bank-level issues. */
  file: string | null;
  /** Dotted field path such as "options[2].text"; null when no single field applies. */
  field: string | null;
  message: string;
  /** Other files involved (duplicates). */
  related: string[];
}

export interface Summary {
  total: number;
  byDomain: Record<DomainId, number>;
  byType: Record<QuestionType, number>;
  unverified: number;
}

export interface ValidationReport {
  ok: boolean;
  issues: ValidationIssue[];
  summary: Summary;
}

export function issue(
  code: IssueCode,
  file: string | null,
  field: string | null,
  message: string,
  related: string[] = [],
): ValidationIssue {
  return { code, file, field, message, related };
}

/** "options[2].text" from a Zod path. */
export function fieldPath(path: readonly PropertyKey[]): string | null {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else out += out ? `.${String(part)}` : String(part);
  }
  return out || null;
}

/** Turns Zod issues into readable ValidationIssues with the given code. */
export function fromZod(
  error: z.ZodError,
  code: IssueCode,
  file: string | null,
  prefix: readonly PropertyKey[] = [],
): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  for (const zi of error.issues) {
    const path = [...prefix, ...zi.path];
    if (zi.code === 'unrecognized_keys') {
      for (const key of zi.keys) {
        out.push(issue(code, file, fieldPath([...path, key]), `unknown field "${key}"`));
      }
      continue;
    }
    let message = zi.message;
    if (zi.code === 'invalid_type' && 'input' in zi && zi.input === undefined) {
      message = 'is required';
    } else if (zi.code === 'invalid_value' && 'values' in zi) {
      message = `must be one of: ${(zi.values as unknown[]).map(String).join(', ')}`;
    }
    out.push(issue(code, file, fieldPath(path), message));
  }
  return out;
}
