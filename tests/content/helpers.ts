import type { Question } from '../../src/content/schema.ts';

/** A valid single-answer question used as a starting point in tests. */
export function validQuestion(overrides: Partial<Record<keyof Question, unknown>> = {}): Record<string, unknown> {
  return {
    id: 'infra-compute-001',
    domain: 'infra',
    skill: 'infra-compute-containers',
    type: 'single',
    scenario: 'Contoso runs twelve small HTTP microservices and wants to pay nothing when idle.',
    question: 'Which compute service should you recommend?',
    options: [
      { id: 'a', text: 'Azure Kubernetes Service (AKS)' },
      { id: 'b', text: 'Azure Container Apps' },
      { id: 'c', text: 'Azure Virtual Machines' },
    ],
    answer: ['b'],
    explanation: 'Container Apps can scale to zero and needs no cluster management.',
    distractorNotes: {
      a: 'AKS needs a cluster that the team must operate.',
      c: 'Virtual machines keep running and cost money when idle.',
    },
    services: ['container-apps', 'aks'],
    refs: ['https://learn.microsoft.com/azure/container-apps/overview'],
    difficulty: 2,
    verified: false,
    ...overrides,
  };
}
