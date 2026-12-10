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

## Other things a reviewer may spot

- `a68270c` moved to "TypeScript 7" module resolution, then `1c6d027` pinned TypeScript 6.0.
- Commit scopes are inconsistent: some `chore(backend):`, almost everything else unscoped.

## To write up in the README at the end

- Process and AI usage: the lists above, and the unedited chat logs in `prompts/`.
- All `/api/events` routes (including both `GET`s) are protected: the assessment lists Events
  under "(Protected)".
- API reference and design decisions (the README still has them as TODO).
