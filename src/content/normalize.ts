// Pure helpers shared by the validator and the app (research.md R6, R8).

/** Key used to detect duplicate questions: case, whitespace and punctuation are ignored. */
export function duplicateKey(scenario: string, question: string): string {
  return `${scenario} ${question}`
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** True for an https URL whose host is exactly learn.microsoft.com. */
export function isLearnUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'learn.microsoft.com';
  } catch {
    return false;
  }
}

/**
 * Canonical form of a Learn URL for comparing evidence URLs with refs:
 * drops the fragment, a leading locale segment (e.g. /en-us/) and trailing slashes; lowercases the path.
 */
export function normalizeLearnUrl(value: string): string {
  const url = new URL(value);
  const path = url.pathname
    .replace(/^\/[a-z]{2}-[a-z]{2}(?=\/|$)/i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  return `${url.protocol}//${url.hostname}${path}${url.search}`;
}
