// Zod schemas for content files: field-level rules only (data-model.md).
// Cross-field rules (answer shape, notes, catalog lookups, verification) live in validate.ts.
import { z } from 'zod';
import { isLearnUrl } from './normalize.ts';

export const DOMAIN_IDS = ['identity', 'data', 'bcdr', 'infra'] as const;
export const QUESTION_TYPES = ['single', 'multi'] as const;
/** Types planned in docs/plan.md for later features; recognised so they can be rejected clearly. */
export const RESERVED_TYPES = ['yesno-series', 'case-study', 'order', 'board'] as const;
export const SERVICE_CATEGORIES = [
  'compute',
  'data',
  'network',
  'identity',
  'integration',
  'monitoring',
  'management',
] as const;

export type DomainId = (typeof DOMAIN_IDS)[number];
export type QuestionType = (typeof QUESTION_TYPES)[number];

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const QUESTION_ID = /^(identity|data|bcdr|infra)-[a-z0-9]+(-[a-z0-9]+)*-\d{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True when an ISO YYYY-MM-DD string names a real calendar date. */
export function isRealDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const text = z
  .string()
  .min(1, 'must not be empty')
  .refine((s) => s.trim() === s, 'must not start or end with whitespace')
  .refine((s) => s.trim().length > 0, 'must not be blank');

const kebabId = z.string().regex(KEBAB, 'must be lowercase kebab-case (e.g. "app-service")');

const learnUrl = z
  .string()
  .refine(isLearnUrl, 'must be an https://learn.microsoft.com/ URL');

const isoDate = z
  .string()
  .refine(isRealDate, 'must be a real date in YYYY-MM-DD format');

function uniqueBy<T>(items: T[], key: (item: T) => string): number[] {
  const seen = new Set<string>();
  const dupes: number[] = [];
  items.forEach((item, i) => {
    const k = key(item);
    if (seen.has(k)) dupes.push(i);
    seen.add(k);
  });
  return dupes;
}

const uniqueStrings = (what: string) => (list: string[], ctx: z.RefinementCtx) => {
  for (const i of uniqueBy(list, (s) => s)) {
    ctx.addIssue({ code: 'custom', path: [i], message: `duplicate ${what} "${list[i]}"` });
  }
};

// data-model.md Option.id, Option.text
export const OptionSchema = z.strictObject({
  id: z.string().regex(/^[a-f]$/, 'must be a single letter a–f'),
  text,
});

// data-model.md Evidence.url, Evidence.quote
export const EvidenceSchema = z.strictObject({
  url: learnUrl,
  quote: text.pipe(
    z.string().min(20, 'must be at least 20 characters').max(400, 'must be at most 400 characters'),
  ),
});

// data-model.md Question.*
export const QuestionSchema = z.strictObject({
  id: z
    .string()
    .regex(QUESTION_ID, 'must look like "<domain>-<topic>-<NNN>", e.g. "infra-compute-012"'),
  domain: z.enum(DOMAIN_IDS),
  skill: kebabId,
  type: z.enum([...QUESTION_TYPES, ...RESERVED_TYPES]),
  scenario: text,
  question: text,
  options: z
    .array(OptionSchema)
    .min(3, 'must have at least 3 options')
    .max(6, 'must have at most 6 options')
    .superRefine((options, ctx) => {
      for (const i of uniqueBy(options, (o) => o.id)) {
        ctx.addIssue({
          code: 'custom',
          path: [i, 'id'],
          message: `duplicate option id "${options[i]!.id}"`,
        });
      }
    }),
  answer: z.array(z.string()),
  explanation: text,
  distractorNotes: z.record(z.string(), text),
  services: z.array(kebabId).min(1, 'must list at least one service').superRefine(uniqueStrings('service')),
  refs: z.array(learnUrl).min(1, 'must have at least one Microsoft Learn reference').superRefine(uniqueStrings('reference')),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)], {
    error: 'must be 1, 2 or 3',
  }),
  verified: z.boolean(),
  verifiedAt: isoDate.optional(),
  evidence: z.array(EvidenceSchema).optional(),
});

export type Question = z.infer<typeof QuestionSchema>;
export type Option = z.infer<typeof OptionSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;

// data-model.md Skill.id, Skill.title
export const SkillSchema = z.strictObject({ id: kebabId, title: text });

// data-model.md SkillGroup.id, SkillGroup.title, SkillGroup.skills
export const SkillGroupSchema = z.strictObject({
  id: kebabId,
  title: text,
  skills: z.array(SkillSchema).min(1, 'must have at least one skill'),
});

// data-model.md Domain.id, Domain.title, Domain.weight, Domain.groups
export const DomainSchema = z.strictObject({
  id: z.enum(DOMAIN_IDS),
  title: text,
  weight: z
    .strictObject({ min: z.number(), max: z.number() })
    .refine((w) => w.min > 0 && w.min <= w.max && w.max <= 100, 'must satisfy 0 < min ≤ max ≤ 100'),
  groups: z.array(SkillGroupSchema).min(1, 'must have at least one group'),
});

export const SkillsCatalogSchema = z.strictObject({
  source: learnUrl,
  outlineDate: isoDate,
  domains: z.array(DomainSchema),
});

// data-model.md Service.id, Service.name, Service.category
export const ServiceSchema = z.strictObject({
  id: kebabId,
  name: text,
  category: z.enum(SERVICE_CATEGORIES),
});

export const ServicesCatalogSchema = z.strictObject({
  services: z.array(ServiceSchema).min(1, 'must list at least one service'),
});

export type Domain = z.infer<typeof DomainSchema>;
export type SkillGroup = z.infer<typeof SkillGroupSchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type Service = z.infer<typeof ServiceSchema>;
export type SkillsCatalog = z.infer<typeof SkillsCatalogSchema>;
export type ServicesCatalog = z.infer<typeof ServicesCatalogSchema>;
