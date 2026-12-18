# Contract: Content Files

The content files are the interface between content authors (you, or Claude) and everything that
reads them (the validator, the app, later features). Field rules are in
[data-model.md](../data-model.md); this file fixes the layout and the exact JSON shape.

## Layout

```text
content/
├── README.md                      # how to add a question; the verification rules
├── catalog/
│   ├── skills.json                # domains → groups → skills
│   └── services.json              # Azure services
└── questions/
    ├── identity/<id>.json
    ├── data/<id>.json
    ├── bcdr/<id>.json
    └── infra/<id>.json
```

- One question per file, named `<id>.json`, in the subfolder for its domain. The validator finds
  every `*.json` under `content/questions/` at any depth. A file whose subfolder is not its
  `domain` raises `FOLDER_MISMATCH`, so the folders always tell the truth when browsing.
- UTF-8, 2-space indentation, trailing newline. Formatting is not validated.

## `content/questions/<domain>/<id>.json`

```json
{
  "id": "infra-compute-001",
  "domain": "infra",
  "skill": "infra-compute-containers",
  "type": "single",
  "scenario": "Contoso runs 12 small HTTP microservices ... Traffic is near zero at night ...",
  "question": "Which compute service should you recommend?",
  "options": [
    { "id": "a", "text": "Azure Kubernetes Service (AKS)" },
    { "id": "b", "text": "Azure Container Apps" },
    { "id": "c", "text": "Azure Container Instances" },
    { "id": "d", "text": "Azure Virtual Machine Scale Sets" }
  ],
  "answer": ["b"],
  "explanation": "Container Apps runs microservices without cluster management and can scale to zero ...",
  "distractorNotes": {
    "a": "AKS fits, but the team must operate the cluster ...",
    "c": "Container Instances has no built-in service discovery or scale rules ...",
    "d": "Scale sets mean managing VMs and the container runtime ..."
  },
  "services": ["container-apps", "aks"],
  "refs": ["https://learn.microsoft.com/azure/container-apps/compare-options"],
  "difficulty": 2,
  "verified": true,
  "verifiedAt": "2026-12-19",
  "evidence": [
    {
      "url": "https://learn.microsoft.com/azure/container-apps/compare-options",
      "quote": "Azure Container Apps enables you to build serverless microservices ..."
    }
  ]
}
```

(Scenario, explanation and quote text are shortened here; the real files hold full text.)

An unverified question omits `verifiedAt` and may omit `evidence`:

```json
{ "...": "...", "verified": false }
```

## `content/catalog/skills.json`

```json
{
  "source": "https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-305",
  "outlineDate": "2026-04-17",
  "domains": [
    {
      "id": "infra",
      "title": "Design infrastructure solutions",
      "weight": { "min": 30, "max": 35 },
      "groups": [
        {
          "id": "infra-compute",
          "title": "Design compute solutions",
          "skills": [
            { "id": "infra-compute-containers", "title": "Recommend a container-based solution" }
          ]
        }
      ]
    }
  ]
}
```

The full catalog holds all 4 domains, 12 groups and 49 skills, with titles taken word for word
from the study guide.

## `content/catalog/services.json`

```json
{
  "services": [
    { "id": "app-service", "name": "Azure App Service", "category": "compute" },
    { "id": "container-apps", "name": "Azure Container Apps", "category": "compute" }
  ]
}
```

The initial list is the ~30 core services from plan §4.4, plus the few that the seed questions
need (for example Azure Batch and Azure SQL Managed Instance).

## Compatibility rules

- Question ids, skill ids and service ids are never renamed or reused once merged to `main`.
  A rename needs a progress migration in a later feature (constitution, content constraints).
- Adding optional fields later is a schema change made in the feature that needs them, together
  with this contract.
