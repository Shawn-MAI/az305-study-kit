// Content validator CLI (contracts/cli.md). Run: npm run validate:content [-- --dir <path>] [--json]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateCatalogs } from '../src/content/catalogs.ts';
import { checkBank, type ContentFile } from '../src/content/validate.ts';
import type { ValidationReport } from '../src/content/issues.ts';
import { formatIssues, formatSummary } from '../src/content/report.ts';

const DEFAULT_DIR = 'content';

const USAGE = `Usage: npm run validate:content [-- [--dir <path>] [--json]]

  --dir <path>  content root containing catalog/ and questions/ (default: ${DEFAULT_DIR})
  --json        print the validation report as JSON
  --help        show this help

Exit codes: 0 valid, 1 validation issues, 2 usage or I/O error.
`;

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const processIo: Io = {
  stdout: (t) => process.stdout.write(t),
  stderr: (t) => process.stderr.write(t),
};

class UsageError extends Error {}

function parseArgs(argv: string[]): { dir: string; json: boolean; help: boolean } {
  const opts = { dir: DEFAULT_DIR, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--dir') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new UsageError('--dir needs a path');
      opts.dir = value;
    } else throw new UsageError(`unknown option "${arg}"`);
  }
  return opts;
}

/** Repo-relative (cwd-relative) path with forward slashes. */
function displayPath(abs: string): string {
  return relative(process.cwd(), abs).split(sep).join('/');
}

function readText(abs: string, what: string): string {
  try {
    return readFileSync(abs, 'utf8');
  } catch {
    throw new UsageError(`${what} not found or unreadable: ${displayPath(abs)}`);
  }
}

export async function main(argv: string[], io: Io = processIo): Promise<number> {
  try {
    const opts = parseArgs(argv);
    if (opts.help) {
      io.stdout(USAGE);
      return 0;
    }

    const root = resolve(opts.dir);
    if (!existsSync(root) || !statSync(root).isDirectory()) {
      throw new UsageError(`content folder not found: ${opts.dir}`);
    }
    const skillsPath = resolve(root, 'catalog/skills.json');
    const servicesPath = resolve(root, 'catalog/services.json');
    const skillsText = readText(skillsPath, 'skills catalog');
    const servicesText = readText(servicesPath, 'services catalog');

    const questionsDir = resolve(root, 'questions');
    if (!existsSync(questionsDir) || !statSync(questionsDir).isDirectory()) {
      throw new UsageError(`questions folder not found: ${displayPath(questionsDir)}`);
    }
    const files: ContentFile[] = (readdirSync(questionsDir, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.json'))
      .map((f) => {
        const abs = resolve(questionsDir, f);
        return { path: displayPath(abs), text: readText(abs, 'question file') };
      });

    const catalogResult = validateCatalogs(skillsText, servicesText, {
      skills: displayPath(skillsPath),
      services: displayPath(servicesPath),
    });

    let report: ValidationReport;
    if (!catalogResult.catalogs) {
      // Questions cannot be checked against broken catalogs; report the catalog problems.
      report = {
        ok: false,
        issues: catalogResult.issues,
        summary: { total: 0, byDomain: { identity: 0, data: 0, bcdr: 0, infra: 0 }, byType: { single: 0, multi: 0 }, unverified: 0 },
      };
    } else {
      report = checkBank(files, catalogResult.catalogs).report;
    }

    if (opts.json) io.stdout(`${JSON.stringify(report, null, 2)}\n`);
    else if (report.ok) io.stdout(`${formatSummary(report.summary)}\n`);
    else io.stderr(`${formatIssues(report.issues, files.length)}\n`);
    return report.ok ? 0 : 1;
  } catch (err) {
    if (err instanceof UsageError) {
      io.stderr(`error: ${err.message}\n\n${USAGE}`);
      return 2;
    }
    throw err;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
