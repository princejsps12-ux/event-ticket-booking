# Event Ticket Booking System

[![CI](https://github.com/princejsps12-ux/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/princejsps12-ux/event-ticket-booking/actions/workflows/ci.yml)

Full-stack take-home for Incubyte, built with strict TDD (red -> green -> refactor in git history).

> Work in progress. Full documentation will be added at the end.

## Live demo

- **App:** https://event-ticket-booking-alpha.vercel.app (Vercel)
- **API:** https://event-ticket-booking-api-8r45.onrender.com (Render; health check at `/health`)
- **Database:** Neon Postgres

The API runs on Render's free tier, which sleeps when idle. A scheduled GitHub Actions workflow
(`keep-alive.yml`) pings `/health` every 10 minutes to keep it awake, and if a request still takes
over 5 seconds the app shows "Waking up the server, this can take up to a minute".

| Role  | Email                      | Password          |
| ----- | -------------------------- | ----------------- |
| User  | `demo-user@boxoffice.dev`  | `demo-user-2026`  |
| Admin | `demo-admin@boxoffice.dev` | `demo-admin-2026` |

These are throwaway accounts for reviewers, on a database that holds only demo data. The demo
user starts with an empty My Bookings; book anything you like.

Demo events: well stocked ones start 1 to 3 months after the last deploy, the sold-out and the
nearly sold-out one 2 to 4 weeks after it, at local IST times (concerts 7:30 PM, conferences
10:00 AM, sports 6:00 AM, theatre 8:00 PM). Every Render build re-runs the idempotent seed, which
moves existing demo events (matched by code) to fresh dates and leaves price and seats alone.

### Deployment

`.github/workflows/ci.yml` runs the backend (Postgres service, migrations, `npm run check`) and the
frontend (`npm run check`, build) as separate jobs on every push and PR to `main`, and uploads a
coverage report from each as an artifact. `render.yaml` defines the API service (build runs
`prisma migrate deploy`, then the idempotent seeds); `frontend/vercel.json` rewrites all routes to
`index.html` so React Router URLs survive a refresh. Secrets (`DATABASE_URL`, `ADMIN_*`) are set in
the Render dashboard, never committed.

Smoke-tested against the live deployment: register, login, list, search, book, cancel (seats
returned), a USER refused on admin create (403), admin create and delete.

### Live click-through (desktop screenshots)

Taken from the live Vercel site with a real Chrome, signed in as the demo user and then the demo
admin, before the demo events' start times were set to the IST times above (so the clock times
in these shots, such as 9:18 AM, are the older arbitrary ones).

| User                                                                | Admin                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Sign in](docs/screenshots/live/01-login.png)                       | [Manage events](docs/screenshots/live/09-admin-events.png)               |
| [Dashboard](docs/screenshots/live/02-dashboard.png)                 | [Create form](docs/screenshots/live/10-admin-create-form.png)            |
| [Search "Hamlet"](docs/screenshots/live/03-search.png)              | [Event created](docs/screenshots/live/11-admin-created.png)              |
| [Choosing tickets](docs/screenshots/live/04-booking-stepper.png)    | [Seats added (20 to 50)](docs/screenshots/live/12-admin-seats-added.png) |
| [Booking confirmed](docs/screenshots/live/05-booking-confirmed.png) | [Edit form](docs/screenshots/live/13-admin-edit-form.png)                |
| [My bookings](docs/screenshots/live/06-my-bookings.png)             | [Event edited](docs/screenshots/live/14-admin-edited.png)                |
| [Cancel dialog](docs/screenshots/live/07-cancel-dialog.png)         | [Delete dialog](docs/screenshots/live/15-admin-delete-dialog.png)        |
| [Booking cancelled](docs/screenshots/live/08-booking-cancelled.png) | [Event deleted](docs/screenshots/live/16-admin-deleted.png)              |

## Structure

- `backend/` - Node, TypeScript, Express, PostgreSQL, Prisma, Jest, Supertest
- `frontend/` - React, TypeScript, Vite, Tailwind, React Router, Vitest, React Testing Library, MSW
- `prompts/` - unedited AI chat logs
- `CLAUDE.md` - rules for AI-assisted sessions

## Quick start (backend)

Requires Node 20+ and Docker.

```bash
docker compose up -d            # dev DB :5434, test DB :5435
cd backend
cp .env.example .env
npm install
npm run db:migrate    # apply migrations to the dev DB
npm test
npm run dev                     # http://localhost:3000/health
```

## One-command check

`npm run check`, run inside `backend/` or `frontend/`, is the gate for that package: format check,
lint, typecheck, then the tests, stopping at the first failure. CI and reviewers should run exactly
this. The backend's tests need the test database (`docker compose up -d`, then
`npm run db:migrate:test`).

## Scripts (backend)

`npm test` | `npm run lint` | `npm run format` | `npm run typecheck` | `npm run build`

## Auth (backend)

- `POST /api/auth/register` - name, email, password (min 8). Always creates a `USER`.
- `POST /api/auth/login` - returns `{ token }`, a JWT with `userId` and `role`.
- Admins are created only by `npm run db:seed` (reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`).
- Tokens expire after `JWT_EXPIRES_IN` (default `1h`). The role lives in the token, so a demoted
  admin keeps access until it expires. A short expiry limits that window; there is no revocation.
- Errors always use `{ "error": { "code", "message" } }`.

## Events (backend)

Every `/api/events` route needs `Authorization: Bearer <token>`. Routes marked **admin** also need
the `ADMIN` role (a `USER` gets 403, no token gets 401). Auth is checked before anything else.

| Method & path                    | Who      | Notes                                                            |
| -------------------------------- | -------- | ---------------------------------------------------------------- |
| `POST /api/events`               | admin    | Create. Duplicate `code` is 409 `EVENT_CODE_EXISTS`.             |
| `GET /api/events`                | any user | Upcoming events only, soonest first.                             |
| `GET /api/events/search`         | any user | Optional filters, all combined with AND (below).                 |
| `PUT /api/events/:id`            | admin    | Partial update. Unknown id 404, code taken by another event 409. |
| `DELETE /api/events/:id`         | admin    | 204 with no body. Unknown id 404, event with bookings 409.       |
| `POST /api/events/:id/add-seats` | admin    | Body `{ "seats": 50 }` (whole number >= 1), added to the count.  |

Search filters: `name` and `venue` (partial, case-insensitive), `category`, `minPrice` / `maxPrice`
(inclusive), `dateFrom` / `dateTo` (inclusive; `YYYY-MM-DD` means that UTC day, or give a full ISO
datetime). Results are upcoming only unless `dateFrom` is given. `minPrice > maxPrice`,
`dateFrom > dateTo`, a bad category or a malformed value is 400. Blank filters are ignored.

Design decisions:

- **Money is exact.** `ticketPrice` is `Decimal(10,2)` in Postgres and travels as a string
  (`"49.99"`), never a float. Input may have at most 2 decimals.
- **Codes are canonical.** A code is trimmed and uppercased before saving and before the uniqueness
  check, so `con-1` and ` CON-1` are the same event. The unique index is the final arbiter.
- **Seats are protected.** `seatsAvailable` is set once at creation and then only goes up through
  `add-seats` (one atomic `UPDATE ... + n`, so concurrent calls are all counted). `PUT` rejects the
  field with 400 so an admin can never overwrite a count that bookings will depend on. A DB
  `CHECK (seatsAvailable >= 0)` backs up the validation.
- **Malformed ids are 400**, well-formed unknown ids are 404.
- **An event with bookings cannot be deleted** (409 `EVENT_HAS_BOOKINGS`). **Cancelled bookings
  count too**: booking history matters more than being able to delete the event, so once anyone has
  booked it (even if they later cancelled) the event stays. The `onDelete: Restrict` foreign key is
  the enforcement, so there is no check-then-delete race; the API only translates the database's
  refusal. The same Restrict protects users who have bookings.

## Bookings (backend)

All routes need `Authorization: Bearer <token>`; any logged-in user may use them.

| Method & path                   | Notes                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `POST /api/events/:id/book`     | Body `{ "tickets": 2 }`, a whole number from 1 up. 201 with the booking.        |
| `GET /api/bookings/me`          | Only your bookings, newest first, with the event's `name`, `venue`, `dateTime`. |
| `POST /api/bookings/:id/cancel` | Cancel your own booking. 200 with the cancelled booking.                        |

A booking stores `userId`, `eventId`, `tickets`, `unitPrice`, `totalPrice`, `status`
(`CONFIRMED` / `CANCELLED`), `bookedAt` and `cancelledAt` (null until cancelled).

| Situation                                           | Response                                    |
| --------------------------------------------------- | ------------------------------------------- |
| `tickets` not a whole number >= 1, or id not a uuid | 400 `VALIDATION_ERROR`                      |
| `tickets` more than the seats left (or sold out)    | 400 `NOT_ENOUGH_SEATS`, seats unchanged     |
| Booking or cancelling once the event has started    | 409 `EVENT_ALREADY_STARTED`                 |
| Unknown event / unknown booking                     | 404 `EVENT_NOT_FOUND` / `BOOKING_NOT_FOUND` |
| Cancelling someone else's booking (admins included) | 403 `FORBIDDEN`                             |
| Cancelling a booking that is already cancelled      | 409 `BOOKING_ALREADY_CANCELLED`             |
| Deleting an event that has bookings (cancelled too) | 409 `EVENT_HAS_BOOKINGS`                    |

Design decisions:

- **Booking never oversells, and never reads then writes.** Seats are taken by one conditional
  `UPDATE ... SET seatsAvailable = seatsAvailable - n WHERE id = ? AND seatsAvailable >= n AND
dateTime > now`, in the same transaction that inserts the booking. Postgres re-checks the
  condition against the latest committed row, so two requests for the last seat cannot both win.
  If the UPDATE matches nothing, the repository reads the event once to say why: unknown, started
  (checked before seats, because it never goes away), or not enough seats. It returns that reason
  as an outcome and the service maps it to the API error, so repositories never know about HTTP.
- **The price is a snapshot.** `unitPrice` is read from the very row the UPDATE locked, so it is the
  price at that instant; `totalPrice = unitPrice x tickets` is exact `Decimal` math. Changing the
  event's price later never touches existing bookings. `totalPrice` is `Decimal(20,2)`, wider than
  the price, because 2^31 tickets at the maximum price needs 18 digits.
- **Cancel cannot double-return seats.** The status flip is one conditional `UPDATE ... WHERE id = ?
AND status = 'CONFIRMED' AND the event has not started`, in the same transaction as the seat
  increment. Of two simultaneous cancels, the second matches nothing, so it gives nothing back and
  answers 409. The SQL Prisma generates for both statements was inspected: each is a single
  `UPDATE ... RETURNING`, the event-start condition being an `EXISTS` in the same statement.
- **403 for someone else's booking, not 404.** Booking ids are random UUIDs, so confirming that one
  exists leaks nothing useful, and a distinct 403 is clearer for clients. An unknown id is still 404.
- **A booking is judged at one instant.** The service passes its own clock reading into the
  repository as `bookedAt` / `cancelledAt`. That one instant decides whether the event has started
  and is the timestamp that gets stored, so tests can fix the clock.
- **Concurrency is tested for real.** `tests/bookings/concurrency.test.ts` fires parallel HTTP
  requests at the real test database (for example 10 requests for 1 ticket on 5 seats: exactly 5
  succeed, seats end at 0). Those tests pass on arrival, so to prove they can fail the booking and
  the cancel were each temporarily rewritten as read-then-write: both mutants were caught on every
  run, except that a plain 2-request double-cancel never caught the broken cancel (0 of 10 runs).
  The 5- and 10-request variants did (10 of 10), so they carry the weight.

## Known limitations

Both of these were reproduced against the test database. Each answers 500 `INTERNAL_ERROR`, and the
transaction rolls back, so no data is corrupted or half-written.

- **A valid token for a user that no longer exists** makes `POST /api/events/:id/book` fail on the
  `Booking.userId` foreign key. Acceptable for now: there is no endpoint that deletes users, so a
  token can only outlive its user through a manual database change.
- **Cancelling when the event's `seatsAvailable` is already the 32-bit maximum (2,147,483,647)**
  overflows the seat increment. Acceptable for now: it needs an admin to have added about two
  billion seats to a single event, far beyond any real venue.

Frontend (part 1 and 2) limitations:

- **No "get one event" endpoint.** The edit form finds its event in the upcoming list instead.
- **The admin page lists upcoming events only**, so events that have already started cannot be
  edited, deleted or given seats from the UI.

## Quick start (frontend)

Needs the backend running (see above). Its CORS allows exactly one origin, `CORS_ORIGIN`, which is
`http://localhost:5173` by default, the port Vite uses.

```bash
cd frontend
cp .env.example .env            # VITE_API_URL=http://localhost:3000
npm install
npm run dev                     # http://localhost:5173
```

`npm test` | `npm run lint` | `npm run typecheck` | `npm run build` | `npm run format`

Tests use MSW to fake the API, so no backend is needed to run them. The dev server uses
`strictPort`: if 5173 is taken it fails instead of picking another port (which CORS would reject).
To use another port, start the backend with a matching `CORS_ORIGIN`.

## Frontend (part 1)

Register, sign in (a 401 anywhere ends the session and returns to the login page), browse upcoming
events as ticket-stub cards, search and filter, and book tickets.

| Sign in                                           | Dashboard                                               |
| ------------------------------------------------- | ------------------------------------------------------- |
| ![Sign in](docs/screenshots/01-login-desktop.png) | ![Dashboard](docs/screenshots/03-dashboard-desktop.png) |

| Booking                                                     | Confirmed                                                       | Sold out                                              |
| ----------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| ![Stepper](docs/screenshots/07-booking-stepper-desktop.png) | ![Confirmed](docs/screenshots/08-booking-confirmed-desktop.png) | ![Sold out](docs/screenshots/05-sold-out-desktop.png) |

Phone layout: [dashboard](docs/screenshots/03-dashboard-mobile.png),
[booking](docs/screenshots/07-booking-stepper-mobile.png),
[confirmed](docs/screenshots/08-booking-confirmed-mobile.png),
[already started](docs/screenshots/06-already-started-mobile.png).

Structure (`frontend/src`): `api/` one typed module per resource over a single `httpClient`
(the only place that calls `fetch`), `auth/` session context, JWT reader and route guards,
`hooks/`, `lib/` pure logic (money, booking rules, filters, validation), `components/`, `pages/`.

Decisions worth knowing:

- **Money is never a float.** Prices stay decimal strings; totals are computed in whole paise with
  `BigInt`, and `Intl.NumberFormat` (`en-IN`) formats the string.
- **Max 10 tickets per booking is a frontend-only UX limit** (`MAX_TICKETS_PER_BOOKING`). The
  backend's rule is unchanged: tickets <= seats available.
- **Times are shown in the viewer's local time with the zone abbreviation**
  (`Sat, 14 Mar · 7:30 PM IST`).
- **Filters live in the URL** (`/?category=CONCERT&maxPrice=2000`) and run on Search. Date filters
  are sent as exact instants for the start and end of the user's local day, because the backend
  reads a bare `YYYY-MM-DD` as a UTC day. Pick a start date to include events that already started.
- **The role comes from decoding the JWT payload** (unverified). It only decides what the UI
  shows; the server checks every request.
- The session token is kept in `localStorage` (one-hour expiry; XSS exposure is the trade-off).

## Frontend (part 2)

**My bookings** lists your bookings as tickets (newest first, as the server sorts them). Cancel is
offered only for a confirmed booking whose event has not started; otherwise the ticket says why
("Already cancelled", "Event already started"). Cancelling asks first in an accessible dialog (focus
trapped, Escape closes, focus returned) and shows the server's error (for example 409 already
cancelled) inside the dialog while the list re-reads itself.

**Manage events** (`/admin`, ADMIN only; a `USER` is redirected home and never sees the nav link):
create, edit (prefilled, sends only changed fields, no seats field), delete (confirmation, the 409
`EVENT_HAS_BOOKINGS` message shown in the dialog) and add seats on each event. Forms mirror the
backend's rules. Any 403 shows "Admins only: this action needs an admin account."

| My bookings                                                 | Cancel dialog                                            |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| ![My bookings](docs/screenshots/09-my-bookings-desktop.png) | ![Cancel](docs/screenshots/10-cancel-dialog-desktop.png) |

| Manage events                                          | Create (validation)                                                | Delete blocked                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------------------- |
| ![Admin](docs/screenshots/11-admin-events-desktop.png) | ![Create](docs/screenshots/12-admin-create-validation-desktop.png) | ![Blocked](docs/screenshots/14-admin-delete-blocked-desktop.png) |

Phone layout: [my bookings](docs/screenshots/09-my-bookings-mobile.png),
[cancel](docs/screenshots/10-cancel-dialog-mobile.png),
[manage events](docs/screenshots/11-admin-events-mobile.png),
[create](docs/screenshots/12-admin-create-validation-mobile.png),
[edit](docs/screenshots/13-admin-edit-mobile.png),
[delete blocked](docs/screenshots/14-admin-delete-blocked-mobile.png).

Limits worth knowing: the API has no "get one event" and lists upcoming events only, so the admin
page (and the edit form, which finds its event in that list) cannot show events that already
started. The role in the token and the server's check come from the same token, so a 403 only
happens with a stale or forged role; the message is covered by tests, not reachable by clicking.

## TODO

- API reference
- Design decisions
- AI usage notes
