@'
# System Design and Analysis

All design deliverables live here. Each one has a matching GitHub issue labelled `design`.

## Deliverables

| File | Issue | Owner team |
|------|-------|------------|
| requirements.md | System requirements analysis | Documentation |
| use-cases.md | Use case diagram and descriptions | Documentation |
| class-diagram.md | Class diagram | Backend |
| erd.md | Entity Relationship Diagram | Database |
| sequence-diagrams.md | Sequence diagrams | Documentation |
| activity-diagrams.md | Activity diagrams | Documentation |
| booking-state-diagram.md | Booking status state diagram | Documentation |
| architecture.md | Architecture and deployment diagram | Backend and Frontend |
| dfd.md | Data flow diagrams (level 0 and 1) | Documentation |
| api-spec.md | API specification | Backend |

## Folder layout
- Markdown documents: docs/design/
- Exported PNG images: docs/design/images/
- Editable sources (.drawio, .puml): docs/design/source/

## Rules
1. Every diagram needs a PNG in images/ AND its editable source (or Mermaid code inside the .md file).
2. Prefer Mermaid. GitHub renders it directly, so reviewers can see it in the PR.
3. File names: lowercase with hyphens, e.g. sequence-login.png.
4. Every diagram must have a title and a short explanation under it.
5. Diagrams must match the database schema and the API. If they differ, fix the diagram or raise an issue.
6. Work on a branch like feature/design-erd and open a PR into develop, same as code.

## Tools
- Mermaid (in markdown), draw.io (diagrams.net), PlantUML

## Mermaid example
```mermaid
sequenceDiagram
    User->>API: POST /api/auth/login
    API->>Database: Find user by email
    Database-->>API: User record
    API-->>User: JWT token
```
'@