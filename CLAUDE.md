# Event Ticket Booking System — Claude Rules

Full-stack take-home (Incubyte). Monorepo: `/backend` (Node + TypeScript + Express + PostgreSQL + Prisma + Jest + Supertest) and `/frontend` (React + Vite + Tailwind + Vitest + React Testing Library). Postgres runs via `docker-compose.yml` (dev DB on port 5434, test DB on port 5435).

Reviewers judge: real TDD visible in git history, clean code + SOLID, clear structure, and honest AI usage. Every rule below serves that.

## 1. Strict TDD (non-negotiable)

Never write production code before its test.

1. **Red** — write a failing test, run it, confirm it fails for the right reason, commit it alone: `test: ...`
2. **Green** — write the minimum code to pass, commit: `feat: ...` (or `fix: ...`)
3. **Refactor** — only if cleanup is needed, tests stay green, commit: `refactor: ...`

- Run the full relevant test suite before every commit. A `test:` (red) commit is the only commit allowed to leave a test failing.
- No pre-commit hook runs tests, because it would block red commits. Discipline replaces the hook.
- Backend tests hit the real test DB (`ticket_test`, port 5435). No mocking the database.
- Tests run serially (`--runInBand`) and reset DB state between tests.
- **A red test must fail on an assertion**, not on "Cannot find module". If the code under test does not exist yet, create an empty stub first (its own `chore:` commit, or in the red commit), so the test fails because the behaviour is missing.
- **Everything a test needs goes in the red commit**: fakes, helpers, fixtures, config in `tests/`. A green commit never edits anything under `tests/`.
- **Schema changes come after a failing test that needs them.** A Prisma model, column, constraint or migration is production code: write the failing test first, then the migration in the green commit.

## 2. Architecture (backend)

`routes -> controllers -> services -> repositories`

- **Routes**: wire URLs to controllers. Nothing else.
- **Controllers**: parse the request, call a service, shape the response. **No business logic.**
- **Services**: all business rules. Depend on repository interfaces, not on Prisma.
- **Repositories**: the only layer that imports Prisma.
- **Validation**: zod schemas at the edge (request bodies, params, query).
- **Errors**: one shared format `{ "error": { "code": "...", "message": "..." } }`, produced by a single error-handling middleware. Services throw typed app errors; controllers never build error responses by hand.
- Follow SOLID. Prefer small, single-purpose modules and dependency injection.

## 3. Commits

- Small commits, one idea each, conventional messages: `test:`, `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`.
- Every commit made with AI help ends with two empty lines and then exactly this trailer:

```
Co-authored-by: Claude <noreply@anthropic.com>
```

- Git's default message cleanup collapses two empty lines into one, so commit with `git commit --cleanup=verbatim` (or `-F` with it) to keep both. Check with `git log -1 --format=%B` before moving on. Never rewrite pushed history to fix spacing.
- Keep a running list of process deviations (test-after commits, schema-first chores, weak reds) in `docs/process-notes.md`, to be written up honestly in the README.
- Never commit secrets. `.env` is ignored; only `.env.example` is tracked.
- Chat logs of AI sessions go unedited into `prompts/`. The only changes allowed are redactions of secrets, tokens, local paths and personal data, each replaced by `<REDACTED>` (see `prompts/README.md`).

## 4. How to work with the user

- Explain **why** whenever you make a design decision.
- **Stop and ask before big decisions** (new dependency, schema design, architecture changes, anything hard to undo). Small, conventional choices: just pick one and mention it.
- Keep changes minimal and focused on the current task. No speculative features.
