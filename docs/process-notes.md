# Process notes

A running, honest list of where the git history departs from strict red -> green -> refactor.
It is raw material for the README's "Process and AI usage" section; nothing here is hidden.
Hashes refer to the history as pushed; it is not rewritten.

## Test-after commits (the test passed on arrival, so it was never red)

| Commit    | What it guards                                                           |
| --------- | ------------------------------------------------------------------------ |
| `84afea4` | auth responses never expose password data                                |
| `d38bbb9` | every search filter combines with the others                             |
| `889cc7d` | code uniqueness and normalisation on event update                        |
| `b474795` | EventService not-found rules (service unit tests, written after service) |
| `0316be4` | exact booking totals and the booking-time price snapshot                 |
| `9e2b08f` | the database itself rejects negative seats                               |
| `7bed732` | no overselling or double-returned seats under concurrency                |
| `bbf5866` | BookingService rules (service unit tests, written after service)         |

`7bed732` was checked by mutation: the booking and the cancel were each temporarily rewritten as
read-then-write and the tests caught both (see the README's Bookings section).

## Schema first, test later (production code with no failing test before it)

- `5c29bcf` User model, initial migration, auth dependencies
- `a209f69` Event model, migration and the `seatsAvailable >= 0` CHECK constraint
- `cc09709` Booking model, migration and test helpers

Rule added to `CLAUDE.md`: a schema change comes after a failing test that needs it.

## Weak reds (failed only on "Cannot find module", not on an assertion)

`16f377d`, `4cbe9a5`, `2f3beaa`, `9da2c07`, `6cd4fff`, and partly `4b177b8`. Every other red
commit (31 of 37) fails on an assertion. Verified by exporting each commit's tree and running only
the tests it added.

Rule added to `CLAUDE.md`: create a stub first so a red test fails on behaviour.

## Green commits that touched `tests/`

- `470208e` strengthened an assertion in the test added by the red commit before it
- `03857a0` moved an existing test onto a new shared fake (a refactor inside a feat commit)
- `bf233d4`, `7348516`, `2a4b8b5` grew the shared fake repository
- `2a5aa33` added `verify` to an inline `TokenService` stub after the interface changed

Rule added to `CLAUDE.md`: anything a test needs goes in the red commit.

## Commit trailer spacing

34 commits (`6fd5a35`, `1c6d027`, `3c43b32` and everything from `cc09709` on) have one empty line
before the `Co-authored-by` trailer instead of the two `CLAUDE.md` asks for. Git still parses it as
a trailer, and rewriting pushed history would look worse than the slip, so it stays.

Cause (reproduced in a scratch repo): git's default message cleanup collapses consecutive empty
lines when a message comes from `-m` or `-F`. Only `--cleanup=verbatim` keeps two. Every commit
from the "typed outcomes" work onward uses `--cleanup=verbatim`.

## The review fixes (after `326de85`): what was and was not red-first

Done red -> green, each red commit failing on an assertion (checked by running it before
committing): the user, event and booking repositories returning outcomes, `bookedAt` /
`cancelledAt` coming from the request instant, the JSON 404, body-parser errors, the `CORS_ORIGIN`
setting, CORS itself, and the decimal-string price in the event schemas.

Committed without a failing test first, on purpose:

- `Outcome.ts` and the `cors` pass-through stub: types and a no-op, added so the red tests fail on
  behaviour and not on "Cannot find module".
- Refactors with the suite green before and after and no new test: typing controller inputs with
  `z.infer`, renaming controller methods, defining roles once, moving the seed script, wrapping
  long lines, and comment-only commits.

Judgement calls to mention: CORS is a small hand-written middleware, not the `cors` package,
because `CLAUDE.md` says to confirm new dependencies. The booking repository now explains why a
booking or cancel was refused (next to the atomic WHERE clauses) and the service only maps the
reason, which removed the duplicated rule from `BookingService`.

## Frontend part 1 (`d8f6afc` to `47502fd`)

How the history departs from strict red -> green -> refactor. Every other behaviour went red
(committed alone, failing on an assertion, checked by running it) and then green. No green commit
touches `frontend/tests/` (checked with `git show --name-only` over the whole range).

Red commits that also contained tests passing on arrival, because the stub already satisfied them
(the rest of that red commit failed): `681c006` (login has no 8-character rule), `60aa0e4` (pinned
timezone; a 401 with no session is not an expiry), `45370b8` (no filters, no params; two cases),
`9b7353c` (the "returns null" cases), `2ebf208` (starts signed out; sign out), `0520805` (signed-in
users see the page), `1c5b4c3` (the `useNow` unmount test) and `b7d09e9` (zones with no abbreviation
fall back to the GMT offset). They guard behaviour that must not regress, but they were never red.

Things done outside the loop, on purpose:

- `d8f6afc` scaffold (`chore`): Vite, Tailwind, Vitest, MSW wiring, no behaviour.
- A green commit was **amended before pushing**: `fe18280` first committed with a TypeScript error
  in `money.ts` (my command chain used `;` so the failed typecheck did not stop the commit). I
  fixed it and amended; nothing had been pushed. Since then every commit runs behind a single gate
  script (tests, lint, typecheck, format) that exits non-zero on any failure.
- Two `style:` commits (`6fef219`, `47502fd`) are layout and typography only, with no new test.
- `c4207a4` is a real bug (`en-US` prints Indian time as `GMT+5:30`, not `IST`) that a page test
  exposed in the middle of a green step. It was fixed red-first: the failing test was committed
  alone (`b7d09e9`) before the fix, and the page work was committed afterwards.
- A test pinned the shape of an implementation: the "Clear filters" test keeps hold of the form
  element, so re-keying the filter bar (my first design) failed and I switched to resetting the
  draft when the applied filters change. The test was not edited.
- `94a3801` (`useNow`) was committed on its own, before the booking panel that uses it.

Choices a reviewer may question:

- Filters live in the URL query string, and the search runs on submit (Enter or the Search button),
  not on every keystroke. This avoids a debounce and a request per character.
- Date filters are turned into exact instants (start and end of the user's local day) because the
  backend reads a bare `YYYY-MM-DD` as a UTC day, which would shift results by up to a day.
- The 10-tickets-per-booking limit is a frontend-only UX rule (`MAX_TICKETS_PER_BOOKING`); the
  backend still allows up to the seats left.
- The role comes from decoding the JWT payload without verifying it. It only decides what the UI
  shows; the server verifies every request.
- The session token is in `localStorage` behind a `TokenStorage` interface (XSS exposure is the
  trade-off; the token expires after an hour).
- Screenshots in `docs/screenshots/` were captured by driving the system Chrome headlessly with
  `puppeteer-core` from a scratch folder outside the repo (nothing was added to `package.json`).

## Frontend part 2 (`17b4c75` to the `refactor:` commit that closes it)

Every behaviour went red (committed alone, failing on assertions or Testing Library "not found"
errors, checked by running it) and then green; no green commit touches `frontend/tests/`.

- Red commits with stubs: `put`/`delete` on the http client, the bookings/events API methods,
  `getCancelState`, `ConfirmDialog` (returns null) and `lib/eventForm.ts`. Stubs typecheck, so only
  the tests fail. A few "accepts valid input" cases in `eventForm.test.ts` passed against the stub
  (it returned no errors), so they were never red.
- A test of mine was wrong: the create-page red asserted a single `status` element while the admin
  list was still loading beside it. Found when the green failed; fixed in its own `test:` commit
  (`ef1f03d`) before the green, not inside it.
- The admin guard green first failed two tests (user at `/admin/events/new`, no such route yet);
  fixed in the same green by putting a catch-all `/admin/*` behind the guard.
- The delete and add-seats tests were first one file; split into two red/green pairs so each green
  left the whole suite passing.
- `AdminEventsPage` started as a heading-only placeholder in the guard commit and was replaced by
  the list in the next red/green pair.
- One `refactor:` with no test: dropped a sentence from the delete dialog that repeated the server's
  409 message.
- Real-backend run-through used a scratch database (`ticket_demo`, dropped afterwards), the backend
  on :3100 and Vite on :5180, because :3000 and :5173 were held by another project. Screenshots
  were taken with `puppeteer-core` from a scratch folder, as in part 1.

## Frontend part 2 follow-ups (`0a0642d` to `7e626a4`)

- `0a0642d` (red, 409 on cancel leaves only Close): one of its tests, "the confirm button stays
  after a 500", passed on arrival because retry was already the behaviour. It guards against
  regressing it, but was never red. The other new tests failed on assertions.
- `79ce912` is a `test:` commit that sits between the red and the green. The new behaviour made an
  older test obsolete (it hit a 409 and then clicked "Keep booking", which no longer exists after a
  409), so the test was updated to click "Close" in its own commit and the green did not touch
  `tests/`. The green first failed that test, which is how it was found.
- `912ebd8` (`chore`) adds the `check` npm script to both packages; no behaviour, no test.

## CI and deployment (`856f614` to the live deploy)

- `856f614`, `07449c9`, `ffe5eaf` are `chore:` commits with no tests: the coverage scripts, the
  GitHub Actions workflow and the Render/Vercel config are configuration, verified by CI itself
  going green on the push rather than by a red test first.
- `@vitest/coverage-v8` is a new frontend dependency, added without a separate approval step because
  the task asked for frontend coverage reports.
- `9fb4867` (red) and its green (demo events seed) follow the normal cycle; the red failed on
  assertions. Pushing them together meant CI only ran on the tip, so the red commit itself was
  never run in CI.
- `48134b9`: `runSeedDemoAdmin.ts` (and `runSeedDemo.ts`) are thin entry points with no tests, like
  the existing `runSeedAdmin.ts`; the logic they call (`seedAdmin`, `seedDemoEvents`) is tested. The
  demo admin's credentials are hard-coded on purpose (throwaway, published in the README).
- Deployment was done by hand in the Render and Vercel dashboards (no Render connector was
  available, and the Vercel connector lacked access to the account's scope), not by Claude. The
  Neon string and the real admin password were entered by the owner, never committed.
- Smoke test of the live app was done with `curl` against the API, plus a check that the deployed
  bundle points at the Render URL, the CORS preflight allows the Vercel origin and deep links
  return the app. The browser UI was not driven with typed passwords, so the sign-in screen, booking
  stepper and admin UI on the live site have not been clicked through by Claude.
- The demo user was registered through the live API (`POST /api/auth/register`).

## Keep-alive, slow-server notice, demo dates and live click-through

- `84f3693` (`chore`): `keep-alive.yml` pings `/health` every 10 minutes. Not testable without the
  live service; checked by triggering it once with `workflow_dispatch` (green). GitHub may delay
  scheduled runs and disables them after 60 days without repository activity, so it is best-effort.
- `be3039c` (red) and `feat: reschedule existing demo events...` (green): the red commit also
  carried the `findByCode` interface method and an empty Prisma stub, plus the fake's new method,
  so the new tests fail on assertions rather than on a missing method. Two of the four seed tests
  passed on arrival (they cover behaviour from the earlier seed); the date window test, the
  reschedule test and `findByCode` were red. The seed's result field changed from `skipped` to
  `rescheduled`.
- `528cd80` (red) and `feat: show a waking-up notice...` (green): the red commit holds stubs
  (a monitor that is never slow, a notice that renders nothing) and a `slowAfterMs` prop threaded
  through `AppProviders`/`ApiProvider` and the `renderApp` test helper, unused until the green. One
  of the two app tests ("shows nothing when the server answers promptly") passed on arrival; it is
  a guard. The monitor is tested with fake timers; the app tests use real timers and a 50 ms
  threshold instead of faking time under Testing Library.
- Polish gap, fixed in the next section: the seed first derived each event's time of day from
  "now + 18 hours", so events started at odd times such as 9:18 AM IST.
- The live click-through (`docs/screenshots/live/`) was scripted with `puppeteer-core` and the local
  Chrome from a scratch folder, typing the published demo passwords into the real login form. Two
  earlier script attempts failed on timing (not waiting for a list to load) after creating real
  bookings, so the demo user has several cancelled Hamlet bookings in its history. The first
  failed run of the admin half also created, and I deleted, a `LIVE-QA` test event.
- The Render service redeployed from the push and re-ran the seeds; the live event dates were
  checked through the API afterwards.

## IST start times and the one-off live cleanup

- `cd36c92` (red) and `feat: schedule demo events at realistic IST start times...` (green): the red
  test checks the IST wall-clock time per category (concerts 19:30, conferences 10:00, sports 06:00,
  theatre 20:00; IST is UTC+05:30 all year). It failed on an assertion ("19:30" vs "09:30"). Stored
  as UTC; the seed picks the IST calendar day of "now + offset" and sets the time on it. The earlier
  date-window tests still pass. Nothing needed a stub.
- The `docs/screenshots/live/` shots predated this change, so they showed the old arbitrary clock
  times. They were retaken in the final docs pass (next section).
- **One-off, manual, not in the seed and not in git:** the five cancelled Hamlet bookings left by my
  failed click-through runs were deleted from the live Neon database with a single transaction
  (`DELETE FROM "Booking" WHERE status = 'CANCELLED' AND "userId" = <demo user>`), after a read-only
  query showed exactly those five rows, and the only bookings in the whole database. The
  transaction rolled back unless it deleted exactly 5. Cancelled bookings had already returned
  their seats, so event seat counts were untouched (DEMO-HAMLET still 120). The connection string
  was passed as an environment variable for that one command and not written to any file. This was
  done by direct SQL because the API has no way to delete a booking.

## Final docs pass (test report, README, live screenshots, prompts)

- **Test report** (`docs/test-report.md`): both suites run with coverage and the numbers copied from
  the `json-summary` output. It was regenerated after the `findById` refactor below.
- **`refactor: remove the unused EventRepository.findById`**: found because it was the only
  uncovered repository method; no service called it. Removed with the suite green before and
  after. Note this refactor commit also deleted the matching unused `jest.fn()` from
  `tests/helpers/fakeEventRepository.ts`, so a refactor commit touched `tests/` (the other
  `findById`, on `BookingRepository`, is used and stays).
- **README claims were checked, not assumed.** Every API example was produced by running a local
  server from a fresh clone against a scratch database (dropped afterwards). The setup steps were
  run from that clone: migrations, backend tests, frontend `check`, the demo seeds and a Vite
  start. Commit counts come from `git log`. The "AI usage" reflection is a draft of my own
  reasoning from the logs and process notes and was handed to the author to check line by line.
- **Live screenshots were retaken with a fresh throwaway account** (`qa-screens@boxoffice.dev`)
  for everything that books or cancels, and the demo admin for admin screens, so the demo user's
  history stayed clean. Claude Code does not type passwords into live sites, so the scripted Chrome
  window stopped at the sign-in forms and the author typed the passwords; the script only waited for
  the session token and filled in the (non-secret) email.
- **The click-through needed several attempts, and the failures left traces.** The first run clicked
  Book before the search had finished filtering, so the QA account booked Indie Sunrise Festival
  and Hamlet (two tickets each); the page shows status text in capitals, so a text check also
  timed out; and a clean-up check ran before the list had loaded. All leftover QA bookings were
  cancelled through the UI (cancelling returns the seats). Afterwards DEMO-INDIE still showed 2 of
  its 5 seats left although the QA account held no confirmed booking, so someone else holds those
  tickets; that was left alone. The QA account itself stays in the live database (the API cannot
  delete users), with several cancelled bookings in its history and a final cancelled Hamlet one. A
  `LIVE-QA` event was created, edited, given seats and deleted again. The scripts live in a scratch
  folder outside the repo and used `puppeteer-core`; nothing was added to `package.json`.
- **`prompts/`**: all nine sessions copied from Claude Code's project folder, byte for byte except
  for redactions: the Neon connection string (host and password too), the real `ADMIN_PASSWORD`
  (printed once by Claude Code in the deployment session), JWTs and other tokens, and local paths.
  The author also asked for their personal email address, which Claude Code puts in its context at
  the start of each session, to be redacted. The last session's file is a snapshot taken before its
  last commits and push. The unredacted originals stay in `~/.claude/projects/`.

## Strict final review and the shared-demo reset

- **Final review findings** (fixed or reported): the README's setup steps broke when run in one
  shell (`cd frontend` straight after the backend block), `CLAUDE.md` said logs go in "unedited"
  although the committed ones are redacted, a stray `prompts/.gitkeep`, and the GitHub keep-alive
  schedule had never fired on its own (only the manual run). A secrets scan of the tree and all
  230 commits found nothing. Two backend red commits (`8c0abf0`, `f461a09`) were re-run from their
  own trees and fail on assertions; the same check on two frontend reds did not run (my harness
  found no test files), so those rely on the earlier checks above.
- **The live demo is being changed by other people.** The "Indie Sunrise Festival" seats went from
  the seeded 5, to 3 (the QA account's booking), to 2, to 0 within an hour, with no confirmed
  bookings on the QA account or the demo user. That is what the shared-demo note and the reset
  are for. A read-only check (the demo user's My Bookings through the browser, since no API
  endpoint lists other users' bookings) showed no bookings for the demo user.
- **Demo reset, red then green.** `test: add failing tests for resetting demo seats...` holds the
  tests plus stubs (`restoreSeats` answering NOT_FOUND, two zero counters on the seed result) so
  the six new tests fail on assertions; it also replaces the old seed test that asserted seats are
  left alone, because that behaviour was deliberately changed. The green commit touches no test.
  `restoreSeats` locks the event row (`SELECT ... FOR UPDATE`), counts confirmed bookings and
  writes the seed value in one transaction; there is no test that races it against a booking, so
  that guarantee is argued from the locking order (booking and cancel update the same row), not
  proven.
- **Daily redeploy workflow** (`demo-reset.yml`) is configuration with no red test, like the CI
  and keep-alive workflows. It needs the `RENDER_DEPLOY_HOOK` repository secret; until it is set
  the job fails with a clear message. The UptimeRobot monitor was added by the author in its
  dashboard, so there is nothing for it in the repository beyond the README.
- **The README was split** into a short front (shared-demo note, 5-minute tour, features, stack,
  architecture, AI usage) and collapsible `<details>` blocks for the API reference, setup,
  deployment, design decisions, the list of deviations and the known limitations.

## Admin password rotation

- **Why:** the real admin password was printed once in a Claude Code chat (the deployment session)
  and those logs are published, redacted. The password therefore has to change, and the seed used to
  skip an existing admin, so `ADMIN_PASSWORD` could not be changed after the first deploy.
- **Red `63e42d8`, green `3d13d1f`.** The seed now replaces the hash when `ADMIN_PASSWORD` does not
  match, through `UserRepository.updateAdminPasswordHash`, one `updateMany` whose `WHERE` has both the
  email and `role = ADMIN`. Four of the new tests failed on assertions in the red commit; the
  never-touch-another-user and refuse-a-USER tests passed against the stub and are regression
  guards, never red. The red commit also holds the stubs, and a one-line addition to an inline
  repository in `AuthService.login.test.ts` so it still implements the interface. The old
  "does not touch the password" test was replaced because that behaviour changed on purpose.
- **Side effect:** the demo admin seed uses the same function, so each deploy also resets that
  public account's password to the published one.
- **Not covered:** the real admin hash is only changed when the Render env var is changed and a
  deploy runs; tokens already issued stay valid until they expire (one hour).

## Other things a reviewer may spot

- `a68270c` moved to "TypeScript 7" module resolution, then `1c6d027` pinned TypeScript 6.0.
- Commit scopes are inconsistent: some `chore(backend):`, almost everything else unscoped.

## README write-up

Done in the final docs pass: the README now has the API reference, design decisions, the TDD
process and deviations, known limitations and the AI usage section, with the chat logs in
`prompts/`.
