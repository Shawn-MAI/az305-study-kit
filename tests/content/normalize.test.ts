import { describe, expect, it } from 'vitest';
import { duplicateKey, isLearnUrl, normalizeLearnUrl } from '../../src/content/normalize.ts';

describe('duplicateKey', () => {
  it('ignores case, whitespace and punctuation', () => {
    const a = duplicateKey('Contoso runs 12 apps.', 'Which service should you recommend?');
    const b = duplicateKey('  contoso RUNS 12   apps', 'which service, should you recommend');
    expect(a).toBe(b);
  });
  it('keeps different words different', () => {
    expect(duplicateKey('Contoso runs 12 apps', 'Q')).not.toBe(duplicateKey('Contoso runs 13 apps', 'Q'));
  });
});

describe('isLearnUrl', () => {
  it.each([
    'https://learn.microsoft.com/azure/key-vault/general/overview',
    'https://learn.microsoft.com/en-us/azure/key-vault/general/overview#section',
  ])('accepts %s', (url) => expect(isLearnUrl(url)).toBe(true));

  it.each([
    'http://learn.microsoft.com/azure/key-vault/general/overview',
    'https://docs.microsoft.com/azure/key-vault/general/overview',
    'https://learn.microsoft.com.evil.com/azure',
    'https://example.com/?u=https://learn.microsoft.com/',
    'not a url',
  ])('rejects %s', (url) => expect(isLearnUrl(url)).toBe(false));
});

describe('normalizeLearnUrl', () => {
  it('drops locale, fragment and trailing slash', () => {
    const base = normalizeLearnUrl('https://learn.microsoft.com/azure/key-vault/general/overview');
    expect(normalizeLearnUrl('https://learn.microsoft.com/en-us/azure/key-vault/general/overview/')).toBe(base);
    expect(normalizeLearnUrl('https://learn.microsoft.com/azure/key-vault/general/overview#intro')).toBe(base);
  });
});
