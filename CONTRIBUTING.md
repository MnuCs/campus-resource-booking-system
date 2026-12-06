# Contributing Guide

Nobody commits or pushes directly to `main` or `develop`. Instead, you work on **your own branch**, then ask for your work to be merged using a **Pull Request (PR)**.

## Quick idea
1. `main` = final, stable code
2. `develop` = where everyone's finished work comes together
3. `feature/...` = your personal workspace for one task

## Step-by-step

### 1. First time only: get the project
    git clone https://github.com/MnuCs/campus-resource-booking-system.git
    cd campus-resource-booking-system

### 2. Pick an issue
Go to the **Issues** tab, choose one for your team, and assign yourself. Comment "I'm working on this" so others know.

### 3. Get the latest code
    git checkout develop
    git pull origin develop

### 4. Create your branch
Name it after your team and task:
    git checkout -b feature/backend-login-api

Examples: `feature/frontend-login-page`, `feature/database-schema`, `feature/docs-user-manual`

### 5. Do your work and commit
    git add .
    git commit -m "feat: add login endpoint"

Commit message starts: `feat:` (new feature), `fix:` (bug fix), `docs:` (documentation), `test:` (tests), `chore:` (setup/other).

### 6. Push YOUR branch (never develop or main)
    git push -u origin feature/backend-login-api

### 7. Open a Pull Request
1. Go to the repo on GitHub. Click **Compare & pull request**.
2. Make sure it says: base `develop` <- compare `your-branch`.
3. Fill in the PR template and mention your issue (e.g. `Closes #3`).
4. Ask a teammate to review it.

### 8. Review and merge
- A teammate reviews your code and approves, or asks for changes.
- Fix any requested changes by committing to the same branch. The PR updates itself.
- Once approved, click **Merge pull request**.

### 9. Clean up
    git checkout develop
    git pull origin develop

## Rules
- Never push directly to `main` or `develop`.
- One branch per task. Keep it small.
- Pull the latest `develop` before starting new work.
- Never commit passwords, API keys or `.env` files.
- Review at least one teammate's PR when asked.
- Stuck? Ask in the group early. Don't wait.

## Who does what
- Backend: APIs, authentication, email
- Frontend: UI and React pages
- Database: schema and SQL
- Testing: tests and bug reports
- Documentation: manuals and docs
- Team Lead: merges `develop` into `main` at each milestone

@'

## Design and diagram work
- Use issues labelled `design`. Put files in docs/design/ (see docs/design/README.md).
- Branch name: feature/design-your-topic (e.g. feature/design-erd).
- Commit message: `docs: add use case diagram`.
- Include the PNG and the editable source file (or Mermaid code) in your PR.
- Design must agree with the schema and API. Ask the Database and Backend teams to review diagrams that affect them.
'@ | Add-Content CONTRIBUTING.md