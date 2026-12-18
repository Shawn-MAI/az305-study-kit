// SC-001: validate a generated 200-question bank and fail if it takes 5 s or more.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from './validate-content.ts';
import { DOMAIN_IDS } from '../src/content/schema.ts';
import type { SkillsCatalog } from '../src/content/schema.ts';

const COUNT = 200;
const LIMIT_MS = 5000;

const dir = mkdtempSync(join(tmpdir(), 'az305-bench-'));
try {
  cpSync('content/catalog', join(dir, 'catalog'), { recursive: true });
  const catalog = JSON.parse(readFileSync('content/catalog/skills.json', 'utf8')) as SkillsCatalog;
  for (let n = 0; n < COUNT; n++) {
    const domain = DOMAIN_IDS[n % DOMAIN_IDS.length]!;
    const skill = catalog.domains.find((d) => d.id === domain)!.groups[0]!.skills[0]!.id;
    const id = `${domain}-bench-${String(n).padStart(3, '0')}`;
    mkdirSync(join(dir, 'questions', domain), { recursive: true });
    writeFileSync(
      join(dir, 'questions', domain, `${id}.json`),
      JSON.stringify({
        id,
        domain,
        skill,
        type: 'single',
        scenario: `Benchmark scenario ${n}: Contoso needs a design that meets requirement number ${n}.`,
        question: 'Which service should you recommend?',
        options: [
          { id: 'a', text: 'Option A' },
          { id: 'b', text: 'Option B' },
          { id: 'c', text: 'Option C' },
          { id: 'd', text: 'Option D' },
        ],
        answer: ['a'],
        explanation: 'Option A meets the requirement.',
        distractorNotes: { b: 'B does not.', c: 'C does not.', d: 'D does not.' },
        services: ['app-service'],
        refs: ['https://learn.microsoft.com/azure/app-service/overview'],
        difficulty: 2,
        verified: false,
      }),
    );
  }

  const start = performance.now();
  let out = '';
  const code = await main(['--dir', dir], { stdout: (t) => (out += t), stderr: (t) => (out += t) });
  const ms = performance.now() - start;
  console.log(out.trim());
  console.log(`\nValidated ${COUNT} questions in ${ms.toFixed(0)} ms (limit ${LIMIT_MS} ms)`);
  if (code !== 0 || ms >= LIMIT_MS) process.exitCode = 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
