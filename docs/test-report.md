# Test report

Generated on **2026-12-11** from commit [`3d13d1f`](https://github.com/princejsps12-ux/event-ticket-booking/commit/3d13d1f4ed2989d2f94fb9441e223cfe1a65fb39)
(the commits after it only change documentation). Node v24.22.0.

Both suites were run with coverage on a clean checkout of that commit's code:

```bash
# backend (needs the test database: docker compose up -d && npm run db:migrate:test)
cd backend && npx jest --runInBand --coverage
# frontend (MSW fakes the API, no backend needed)
cd frontend && npx vitest run --coverage
```

## Results

| Suite | Test files | Tests | Passed | Failed | Skipped | Runtime |
| --- | --- | --- | --- | --- | --- | --- |
| Backend (Jest + Supertest, real Postgres) | 43 | 346 | 346 | 0 | 0 | 4.9 s |
| Frontend (Vitest + React Testing Library + MSW) | 33 | 275 | 275 | 0 | 0 | 4.9 s |
| **Total** | **76** | **621** | **621** | **0** | **0** | |

`npm run check` (format check, lint, typecheck, tests) also passes in both packages, and the same
gate runs in CI on every push (see the CI badge in the README).

## Coverage

Whole-package totals (the headline numbers):

| Suite | Lines | Branches | Functions | Statements |
| --- | --- | --- | --- | --- |
| Backend | 98.85% (520/526) | 91.93% (171/186) | 100.00% (119/119) | 97.57% (563/577) |
| Frontend | 99.26% (676/681) | 96.67% (524/542) | 99.59% (246/247) | 98.47% (773/785) |

### Backend, by folder (`backend/src`)

| Area | Lines | Branches | Functions |
| --- | --- | --- | --- |
| `(root files)` | 100.0% | 100.0% | 100.0% |
| `config/` | 100.0% | 100.0% | 100.0% |
| `controllers/` | 100.0% | 50.0% | 100.0% |
| `domain/` | 100.0% | 100.0% | 100.0% |
| `errors/` | 100.0% | 100.0% | 100.0% |
| `lib/` | 91.7% | 100.0% | 100.0% |
| `middleware/` | 100.0% | 100.0% | 100.0% |
| `repositories/` | 94.3% | 82.5% | 100.0% |
| `routes/` | 100.0% | 100.0% | 100.0% |
| `schemas/` | 100.0% | 100.0% | 100.0% |
| `security/` | 100.0% | 83.3% | 100.0% |
| `seed/` | 100.0% | 81.2% | 100.0% |
| `services/` | 100.0% | 100.0% | 100.0% |
| **All files** | **98.85%** | **91.93%** | **100.00%** |

### Frontend, by folder (`frontend/src`)

| Area | Lines | Branches | Functions |
| --- | --- | --- | --- |
| `(root files)` | 66.7% | 100.0% | 100.0% |
| `api/` | 100.0% | 91.2% | 100.0% |
| `auth/` | 100.0% | 98.0% | 100.0% |
| `components/` | 98.4% | 97.6% | 100.0% |
| `hooks/` | 100.0% | 97.2% | 100.0% |
| `lib/` | 100.0% | 97.0% | 100.0% |
| `pages/` | 99.2% | 96.9% | 97.6% |
| **All files** | **99.26%** | **96.67%** | **99.59%** |

## Reading the numbers

- Coverage is a by-product here, not a target: the code was written test-first, so each line exists
  because a failing test asked for it. The numbers do not prove the tests are good. The
  concurrency tests were checked separately by mutation (see the README's Bookings section).
- What the backend does not cover, from the per-file report: the `throw error` that re-raises an
  unexpected database error after the known-error checks in the Prisma repositories; the
  `!req.user` guard in `BookingController` (the `authenticate` middleware makes it unreachable);
  one branch in `TokenService` for a non-object JWT payload; and the branches of the demo seed's
  refresh for an event that vanishes between the create and the update (a race the tests cannot
  stage without mocking the database). An earlier run of this report (at `12a628d`) also showed the unused
  `EventRepository.findById`; it was removed in `d736ccd`, which is why functions are now 100%.
- Excluded from backend coverage (see `backend/jest.config.js`): the generated Prisma client,
  `src/server.ts` and the thin `src/seed/run*.ts` entry points. The functions they call are tested.
- The percentages come from the `json-summary` reporter; the counts in brackets are covered/total.
