import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateCatalogs } from '../../src/content/catalogs.ts';

const realSkills = readFileSync('content/catalog/skills.json', 'utf8');
const realServices = readFileSync('content/catalog/services.json', 'utf8');

// Loose JSON shape for test mutations.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

function skillsWith(mutate: (c: Json) => void): string {
  const c = JSON.parse(realSkills);
  mutate(c);
  return JSON.stringify(c);
}
function servicesWith(mutate: (c: Json) => void): string {
  const c = JSON.parse(realServices);
  mutate(c);
  return JSON.stringify(c);
}

describe('validateCatalogs', () => {
  it('accepts the real catalogs: 4 domains, 12 groups, 49 skills', () => {
    const { issues, catalogs } = validateCatalogs(realSkills, realServices);
    expect(issues).toEqual([]);
    expect(catalogs!.domains.size).toBe(4);
    const groups = [...catalogs!.domains.values()].flatMap((d) => d.groups);
    expect(groups).toHaveLength(12);
    expect(catalogs!.skills.size).toBe(49);
    expect(catalogs!.skills.get('infra-compute-containers')?.domain).toBe('infra');
  });

  it.each<[string, string, string]>([
    ['duplicate skill id', skillsWith((c) => c.domains[0].groups[0].skills.push({ ...c.domains[0].groups[0].skills[0] })), 'duplicate skill id'],
    ['duplicate group id', skillsWith((c) => c.domains[0].groups.push({ ...c.domains[0].groups[0] })), 'duplicate group id'],
    ['skill id with wrong domain prefix', skillsWith((c) => (c.domains[0].groups[0].skills[0].id = 'infra-x')), 'must start with "identity-"'],
    ['missing domain', skillsWith((c) => c.domains.pop()), 'is missing'],
    ['invalid JSON', '{', 'not valid JSON'],
  ])('reports %s in skills.json', (_name, skills, message) => {
    const { issues, catalogs } = validateCatalogs(skills, realServices);
    expect(catalogs).toBeNull();
    expect(issues.every((i) => i.code === 'CATALOG')).toBe(true);
    expect(issues.map((i) => i.message).join('\n')).toContain(message);
  });

  it.each<[string, string, string]>([
    ['duplicate service id', servicesWith((c) => c.services.push({ ...c.services[0] })), 'duplicate service id'],
    ['unknown category', servicesWith((c) => (c.services[0].category = 'security')), 'must be one of'],
  ])('reports %s in services.json', (_name, services, message) => {
    const { issues, catalogs } = validateCatalogs(realSkills, services);
    expect(catalogs).toBeNull();
    expect(issues[0]?.code).toBe('CATALOG');
    expect(issues.map((i) => i.message).join('\n')).toContain(message);
  });
});
