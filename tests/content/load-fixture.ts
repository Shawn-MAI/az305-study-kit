import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCatalogs, type Catalogs } from '../../src/content/catalogs.ts';

export const FIXTURES = 'tests/fixtures/content';

/** Reads a fixture bank the same way the CLI does: repo-relative paths, forward slashes. */
export function loadFixture(name: string): { files: { path: string; text: string }[]; catalogs: Catalogs } {
  const dir = `${FIXTURES}/${name}`;
  const { catalogs, issues } = validateCatalogs(
    readFileSync(`${dir}/catalog/skills.json`, 'utf8'),
    readFileSync(`${dir}/catalog/services.json`, 'utf8'),
  );
  if (!catalogs) throw new Error(`fixture catalogs invalid: ${JSON.stringify(issues)}`);
  const files = (readdirSync(`${dir}/questions`, { recursive: true }) as string[])
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => {
      const path = `${dir}/questions/${f.split('\\').join('/')}`;
      return { path, text: readFileSync(join(path), 'utf8') };
    });
  return { files, catalogs };
}
