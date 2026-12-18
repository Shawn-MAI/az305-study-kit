// validateCatalogs(): parses and checks the skills and services catalogs (FR-021).
import { fromZod, issue, type ValidationIssue } from './issues.ts';
import {
  DOMAIN_IDS,
  ServicesCatalogSchema,
  SkillsCatalogSchema,
  type Domain,
  type DomainId,
  type Service,
  type SkillsCatalog,
} from './schema.ts';

export const SKILLS_PATH = 'content/catalog/skills.json';
export const SERVICES_PATH = 'content/catalog/services.json';

export interface SkillInfo {
  id: string;
  title: string;
  domain: DomainId;
  groupId: string;
  groupTitle: string;
}

export interface Catalogs {
  skillsCatalog: SkillsCatalog;
  domains: Map<DomainId, Domain>;
  skills: Map<string, SkillInfo>;
  services: Map<string, Service>;
}

export interface CatalogResult {
  issues: ValidationIssue[];
  /** Present only when the catalogs are valid. */
  catalogs: Catalogs | null;
}

function parseJson(text: string, file: string, issues: ValidationIssue[]): unknown {
  try {
    return JSON.parse(text);
  } catch (err) {
    issues.push(issue('CATALOG', file, null, `not valid JSON: ${(err as Error).message}`));
    return undefined;
  }
}

export function validateCatalogs(
  skillsText: string,
  servicesText: string,
  paths: { skills: string; services: string } = { skills: SKILLS_PATH, services: SERVICES_PATH },
): CatalogResult {
  const issues: ValidationIssue[] = [];
  const skillsRaw = parseJson(skillsText, paths.skills, issues);
  const servicesRaw = parseJson(servicesText, paths.services, issues);

  const skillsParsed =
    skillsRaw === undefined ? undefined : SkillsCatalogSchema.safeParse(skillsRaw, { reportInput: true });
  if (skillsParsed && !skillsParsed.success) issues.push(...fromZod(skillsParsed.error, 'CATALOG', paths.skills));

  const servicesParsed =
    servicesRaw === undefined ? undefined : ServicesCatalogSchema.safeParse(servicesRaw, { reportInput: true });
  if (servicesParsed && !servicesParsed.success) {
    issues.push(...fromZod(servicesParsed.error, 'CATALOG', paths.services));
  }

  const domains = new Map<DomainId, Domain>();
  const skills = new Map<string, SkillInfo>();
  const services = new Map<string, Service>();

  if (skillsParsed?.success) {
    const groupIds = new Set<string>();
    skillsParsed.data.domains.forEach((domain, d) => {
      if (domains.has(domain.id)) {
        issues.push(issue('CATALOG', paths.skills, `domains[${d}].id`, `domain "${domain.id}" is listed twice`));
      }
      domains.set(domain.id, domain);
      domain.groups.forEach((group, g) => {
        const gField = `domains[${d}].groups[${g}]`;
        if (groupIds.has(group.id)) {
          issues.push(issue('CATALOG', paths.skills, `${gField}.id`, `duplicate group id "${group.id}"`));
        }
        groupIds.add(group.id);
        if (!group.id.startsWith(`${domain.id}-`)) {
          issues.push(
            issue('CATALOG', paths.skills, `${gField}.id`, `group id "${group.id}" must start with "${domain.id}-"`),
          );
        }
        group.skills.forEach((skill, s) => {
          const sField = `${gField}.skills[${s}].id`;
          if (skills.has(skill.id)) {
            issues.push(issue('CATALOG', paths.skills, sField, `duplicate skill id "${skill.id}"`));
          }
          if (!skill.id.startsWith(`${domain.id}-`)) {
            issues.push(
              issue('CATALOG', paths.skills, sField, `skill id "${skill.id}" must start with "${domain.id}-"`),
            );
          }
          skills.set(skill.id, {
            id: skill.id,
            title: skill.title,
            domain: domain.id,
            groupId: group.id,
            groupTitle: group.title,
          });
        });
      });
    });
    for (const id of DOMAIN_IDS) {
      if (!domains.has(id)) issues.push(issue('CATALOG', paths.skills, 'domains', `domain "${id}" is missing`));
    }
  }

  if (servicesParsed?.success) {
    servicesParsed.data.services.forEach((service, i) => {
      if (services.has(service.id)) {
        issues.push(issue('CATALOG', paths.services, `services[${i}].id`, `duplicate service id "${service.id}"`));
      }
      services.set(service.id, service);
    });
  }

  if (issues.length > 0 || !skillsParsed?.success || !servicesParsed?.success) {
    return { issues, catalogs: null };
  }
  return { issues, catalogs: { skillsCatalog: skillsParsed.data, domains, skills, services } };
}
