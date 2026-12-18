import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../../scripts/validate-content.ts';
import { FIXTURES } from './load-fixture.ts';

async function run(...argv: string[]) {
  let stdout = '';
  let stderr = '';
  const code = await main(argv, { stdout: (s) => (stdout += s), stderr: (s) => (stderr += s) });
  return { code, stdout, stderr };
}

const tmp = mkdtempSync(join(tmpdir(), 'az305-cli-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('validate-content CLI', () => {
  it('exits 0 on the valid fixture and prints the summary to stdout', async () => {
    const r = await run('--dir', `${FIXTURES}/valid`);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('✓ 4 questions valid');
    expect(r.stdout).toContain('infra 1 · identity 1 · data 1 · bcdr 1');
    expect(r.stdout).toContain('unverified 3');
    expect(r.stderr).toBe('');
  });

  it('exits 1 on the broken fixture and prints issues to stderr', async () => {
    const r = await run('--dir', `${FIXTURES}/broken`);
    expect(r.code).toBe(1);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain(`${FIXTURES}/broken/questions/infra/infra-broken-010.json`);
    expect(r.stderr).toContain('ANSWER_SHAPE');
    expect(r.stderr).toMatch(/✗ \d+ issues in \d+ files \(25 files checked\)/);
  });

  it('exits 1 with EMPTY_BANK under a General heading on the empty fixture', async () => {
    const r = await run('--dir', `${FIXTURES}/empty`);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/^General\n\s+EMPTY_BANK/);
  });

  it('exits 1 with CATALOG issues when a catalog is invalid', async () => {
    const dir = join(tmp, 'bad-catalog');
    cpSync(`${FIXTURES}/valid`, dir, { recursive: true });
    writeFileSync(join(dir, 'catalog/services.json'), '{"services": []}');
    const r = await run('--dir', dir);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('CATALOG');
  });

  it('prints the report as JSON with --json', async () => {
    const r = await run('--dir', `${FIXTURES}/broken`, '--json');
    expect(r.code).toBe(1);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(false);
    expect(report.issues.length).toBeGreaterThan(0);
    expect(report.summary).toHaveProperty('byDomain');
  });

  it('exits 2 when --dir does not exist', async () => {
    const r = await run('--dir', join(tmp, 'nope'));
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('not found');
  });

  it('exits 2 when a catalog file is missing', async () => {
    const dir = join(tmp, 'no-catalog');
    mkdirSync(join(dir, 'questions'), { recursive: true });
    const r = await run('--dir', dir);
    expect(r.code).toBe(2);
  });

  it('exits 2 for an unknown option or a --dir without a value', async () => {
    expect((await run('--verbose')).code).toBe(2);
    expect((await run('--dir')).code).toBe(2);
  });

  it('prints usage with --help and exits 0', async () => {
    const r = await run('--help');
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('Usage');
  });

  it('defaults to the content folder', () => {
    expect(readFileSync('scripts/validate-content.ts', 'utf8')).toContain("'content'");
  });
});
