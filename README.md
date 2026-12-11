# Box Office: Event Ticket Booking System

[![CI](https://github.com/princejsps12-ux/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/princejsps12-ux/event-ticket-booking/actions/workflows/ci.yml)

Browse upcoming events, book tickets without ever overselling a seat, cancel, and manage events as
an admin. A full-stack take-home for Incubyte, built test-first: nearly every behaviour starts as a
failing `test:` commit followed by a passing `feat:` commit in the git history.

> **Shared demo.** The live app is public and its admin login is published on purpose, so you are
> welcome to try everything: book, cancel, create, edit and delete events. It resets daily: a
> scheduled job redeploys the API at about 03:00 IST, and the demo seed then moves the demo events'
> dates forward and puts their seats back, unless a confirmed booking exists. Bookings you leave
> confirmed (and events you create) stay until cancelled or deleted, so please cancel what you book.

## 5-minute tour

1. **Open the live app:** https://event-ticket-booking-alpha.vercel.app (API:
   https://event-ticket-booking-api-8r45.onrender.com, Neon Postgres). Sign in with a demo login.
   If the API was asleep, the first request can take up to a minute and the app says so.

   | Role  | Email                      | Password          |
   | ----- | -------------------------- | ----------------- |
   | User  | `demo-user@boxoffice.dev`  | `demo-user-2026`  |
   | Admin | `demo-admin@boxoffice.dev` | `demo-admin-2026` |

2. **What you will see** (desktop screenshots of the live site):

   | Dashboard                                                           | Booking confirmed                                                                  | Admin: manage events                                                       |
   | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
   | <img src="docs/screenshots/live/02-dashboard.png" alt="Dashboard"> | <img src="docs/screenshots/live/05-booking-confirmed.png" alt="Booking confirmed"> | <img src="docs/screenshots/live/09-admin-events.png" alt="Manage events"> |

3. **The three strongest engineering points:**
   - **It cannot oversell.** Booking is one conditional `UPDATE ... WHERE seatsAvailable >= n` in the
     same transaction as the booking insert, with a price snapshot taken from the locked row. Parallel
     requests against a real Postgres prove it, and a mutation check proved the tests can fail
     ([how](#how-concurrency-is-handled)).
   - **Money is exact end to end.** `Decimal(10,2)` in the database, prices as strings in the API,
     `BigInt` paise in the UI. No float touches a price or a total.
   - **The history is the evidence.** 92 `test:` commits, most of them failing red tests followed by
     the code that passes them; 621 tests, CI green on every push; every departure from strict
     red-green is listed with commit hashes in [docs/process-notes.md](docs/process-notes.md)
     ([TDD process](#tdd-process)).

4. **Where to look next:** [Features](#features-and-the-assessment-requirements) ·
   [Architecture](#architecture) · [API reference](#api-reference) ·
   [Test report](docs/test-report.md) · [My AI usage](#my-ai-usage) · [Chat logs](prompts/README.md)

## Screenshots

The three above are the highlights; the rest of the live click-through and the phone layouts are
below (desktop shots are 1440 px wide, taken from the live site).

<details>
<summary>All screenshots: the full live click-through and the phone layouts</summary>

### Live click-through, user

Signed in as a fresh throwaway account: search, book, see My Bookings, cancel.

| Sign in                                                       | Dashboard                                                       |
| ------------------------------------------------------------- | --------------------------------------------------------------- |
| <img src="docs/screenshots/live/01-login.png" alt="Sign in">   | <img src="docs/screenshots/live/02-dashboard.png" alt="Dashboard"> |
| **Search "Hamlet"**                                           | **Choosing tickets**                                            |
| <img src="docs/screenshots/live/03-search.png" alt="Search">   | <img src="docs/screenshots/live/04-booking-stepper.png" alt="Stepper"> |
| **Booking confirmed**                                         | **My bookings**                                                 |
| <img src="docs/screenshots/live/05-booking-confirmed.png" alt="Confirmed"> | <img src="docs/screenshots/live/06-my-bookings.png" alt="My bookings"> |
| **Cancel dialog**                                             | **Booking cancelled**                                           |
| <img src="docs/screenshots/live/07-cancel-dialog.png" alt="Cancel dialog"> | <img src="docs/screenshots/live/08-booking-cancelled.png" alt="Cancelled"> |

### Live click-through, admin

Signed in as the demo admin: create, add seats, edit, delete (on a throwaway `LIVE-QA` event that
was deleted again).

| Manage events                                                  | Create form                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------------------- |
| <img src="docs/screenshots/live/09-admin-events.png" alt="Manage events"> | <img src="docs/screenshots/live/10-admin-create-form.png" alt="Create form"> |
| **Event created**                                              | **Seats added (20 to 50)**                                           |
| <img src="docs/screenshots/live/11-admin-created.png" alt="Created"> | <img src="docs/screenshots/live/12-admin-seats-added.png" alt="Seats added"> |
| **Edit form**                                                  | **Event edited**                                                     |
| <img src="docs/screenshots/live/13-admin-edit-form.png" alt="Edit form"> | <img src="docs/screenshots/live/14-admin-edited.png" alt="Edited"> |
| **Delete dialog**                                              | **Event deleted**                                                    |
| <img src="docs/screenshots/live/15-admin-delete-dialog.png" alt="Delete dialog"> | <img src="docs/screenshots/live/16-admin-deleted.png" alt="Deleted"> |

### Other states (local run-through)

Captured against a local backend while building the frontend, so they show states that are hard to
reach on the live site (validation errors, a sold-out event, an event that already started, delete
blocked by bookings).

| Sign in                                            | Register validation                                           | Search results                                             |
| -------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| ![Sign in](docs/screenshots/01-login-desktop.png)  | ![Validation](docs/screenshots/02-register-validation-desktop.png) | ![Search](docs/screenshots/04-search-filtered-desktop.png) |

| Sold out                                           | Already started                                            | Delete blocked                                                   |
| -------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| ![Sold out](docs/screenshots/05-sold-out-desktop.png) | ![Started](docs/screenshots/06-already-started-desktop.png) | ![Blocked](docs/screenshots/14-admin-delete-blocked-desktop.png) |

Phone layout: [dashboard](docs/screenshots/03-dashboard-mobile.png),
[booking](docs/screenshots/07-booking-stepper-mobile.png),
[confirmed](docs/screenshots/08-booking-confirmed-mobile.png),
[already started](docs/screenshots/06-already-started-mobile.png),
[my bookings](docs/screenshots/09-my-bookings-mobile.png),
[cancel dialog](docs/screenshots/10-cancel-dialog-mobile.png),
[manage events](docs/screenshots/11-admin-events-mobile.png),
[create form validation](docs/screenshots/12-admin-create-validation-mobile.png),
[edit](docs/screenshots/13-admin-edit-mobile.png),
[delete blocked](docs/screenshots/14-admin-delete-blocked-mobile.png).

</details>

## Features and the assessment requirements

| Requirement                                                    | How it is met                                                                                                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/register`, `POST /api/auth/login`              | bcrypt-hashed passwords, JWT with `userId` and `role`. Register always creates a `USER`; admins exist only via the seed script.                       |
| Events: `POST/GET/PUT/DELETE /api/events`                      | Admin-only create, update, delete; any logged-in user lists upcoming events. **All events routes need a token**, because the assessment lists them under "(Protected)". |
| Event fields: id, code, name, venue, category, date, price, seats | `Event` model: uuid id, unique `code`, `category` enum (CONCERT, CONFERENCE, SPORTS, THEATRE), UTC `dateTime`, `Decimal(10,2)` price, `seatsAvailable`.  |
| Unique event code on add and update                            | Codes are trimmed and uppercased, then guarded by a unique index; a clash is 409 `EVENT_CODE_EXISTS` on both create and update.                       |
| `GET /api/events/search`                                       | Name, venue (partial, case-insensitive), category, date range, price range. All filters combine with AND; invalid ranges are 400.                      |
| `POST /api/events/:id/add-seats`                               | Atomic `seatsAvailable + n`, so concurrent calls are all counted. `PUT` refuses to touch the seat count.                                               |
| `POST /api/events/:id/book`                                    | Tickets must be a whole number >= 1 and <= seats left (400 with a clear message, seats unchanged). Past events are refused (409). One conditional UPDATE, no overselling. |
| Booking stores user, event, tickets, total price, time, status | `Booking` keeps `unitPrice` (a snapshot) and `totalPrice`, `bookedAt`, `status`, `cancelledAt`.                                                       |
| `GET /api/bookings/me`                                         | Only your bookings, newest first, with the event's name, venue and date.                                                                              |
| `POST /api/bookings/:id/cancel`                                | Only the owner (403 otherwise), only before the event starts, not twice (409); seats go back in the same transaction.                                  |
| Frontend: register, login, browse, search, book, my bookings   | React app: ticket-stub cards, filter bar (filters live in the URL), live booking total, My Bookings with a cancel dialog.                              |
| Frontend: admin                                                | `/admin` for admins only: create, edit, delete and add seats, with the server's errors shown inline.                                                   |
| "Show your creativity"                                         | Events are drawn as ticket stubs with a stamped confirmation; responsive from phone to desktop, keyboard accessible, with loading, empty and error states. |
| TDD, clean code, SOLID, co-author trailer, AI usage            | See [TDD process](#tdd-process), [Architecture](#architecture) and [My AI usage](#my-ai-usage). Every commit carries the trailer.                     |

Beyond the brief: a CI pipeline, a deployed demo, a one-command quality gate, an exact-money
design (no floats anywhere), and concurrency tests that hit a real database.

## Tech stack

| Layer      | Choice                                                         | Why, in one line                                                                                          |
| ---------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Language   | TypeScript everywhere                                          | One language across the stack; the compiler catches the layer mistakes tests would otherwise find later.   |
| API        | Node, Express 5                                                | Small and explicit, so the route -> controller -> service -> repository layering stays visible.          |
| Database   | PostgreSQL 16                                                  | Row-level atomic updates, `CHECK` constraints, foreign keys and `Decimal` are exactly what bookings need. |
| ORM        | Prisma 7 (driver adapter `pg`)                                 | Typed queries and versioned migrations; imported only inside the repositories.                            |
| Validation | zod                                                            | One schema per request body, params and query, at the edge; also used to type the controllers.           |
| Auth       | `bcrypt` + `jsonwebtoken`                                      | Stateless tokens carrying the role; a fixed cost factor is configurable for tests.                        |
| Backend tests | Jest + Supertest, real Postgres                              | Tests run the real SQL, so the concurrency guarantees are actually exercised (no database mocks).        |
| Frontend   | React 19, Vite, Tailwind 4, React Router 7                      | Fast feedback and utility CSS for the ticket-stub design without a component library.                    |
| Frontend tests | Vitest, React Testing Library, MSW                          | Tests drive the UI like a user and fake only the network.                                                 |
| Tooling    | ESLint, Prettier, `npm run check`, GitHub Actions               | One gate for format, lint, types and tests, run identically locally and in CI.                           |
| Hosting    | Vercel (frontend), Render (API), Neon (Postgres)               | All have free tiers, so the live demo costs nothing.                                                      |

## Architecture

```text
.
├── backend/
│   ├── prisma/              schema.prisma and the migrations
│   ├── src/
│   │   ├── routes/          URL -> controller wiring, nothing else
│   │   ├── controllers/     parse the request, call one service method, shape the response
│   │   ├── services/        every business rule (AuthService, EventService, BookingService)
│   │   ├── repositories/    the only layer that imports Prisma (interfaces + Prisma classes)
│   │   ├── schemas/         zod schemas for bodies, params and queries
│   │   ├── middleware/      authenticate, requireAdmin, validate*, cors, notFound, errorHandler
│   │   ├── errors/          typed AppError subclasses (status + stable code)
│   │   ├── domain/          plain types and constants (Event, Booking, User, roles)
│   │   ├── security/        PasswordHasher, TokenService
│   │   ├── seed/            admin seed and the idempotent demo-event seed
│   │   ├── container.ts     builds the object graph (dependency injection by hand)
│   │   └── app.ts           assembles middleware and routers
│   └── tests/               mirrors src/, plus helpers and fakes
├── frontend/
│   └── src/                 api/ (one typed module per resource over a single httpClient),
│                            auth/ (session context, JWT reader, route guards), hooks/,
│                            lib/ (pure logic: money, booking rules, filters, validation),
│                            components/, pages/
├── docs/                    process-notes.md, test-report.md, screenshots/
├── prompts/                 the AI chat logs (see prompts/README.md)
├── .github/workflows/       ci.yml, keep-alive.yml
├── docker-compose.yml       dev DB on :5434 and test DB on :5435
└── render.yaml              Render blueprint for the API
```

### Layers

`route -> controller -> service -> repository`, enforced by convention and by the types:

- **Routes** only wire a URL to a controller and attach middleware (auth, validation).
- **Controllers** parse the request, make one service call and shape the response. No business
  logic, and they never build error responses by hand.
- **Services** hold all the rules and depend on repository _interfaces_, so they are unit-tested
  against fakes and have never heard of Prisma or HTTP.
- **Repositories** are the only code that imports Prisma. They return plain domain objects and
  _outcomes_ (for example `{ ok: false, reason: 'NOT_ENOUGH_SEATS' }`); they never throw
  HTTP-shaped errors.
- **Errors**: services throw typed `AppError`s; a single `errorHandler` middleware turns them into
  `{ "error": { "code", "message" } }`. Unknown failures become a generic 500 and are logged.
- **Dependency injection**: `container.ts` wires everything by hand, so tests can build the app
  with fakes and the SOLID boundaries stay visible.

### How concurrency is handled

The risk is two people booking the last seat at the same moment. A read-then-write ("how many seats
are left? ... now subtract") would let both through. Instead:

1. **Atomic conditional UPDATE.** Booking runs one statement, in the same transaction that inserts
   the booking: `UPDATE "Event" SET "seatsAvailable" = "seatsAvailable" - n WHERE id = ? AND
"seatsAvailable" >= n AND "dateTime" > now`. Postgres re-checks the condition against the latest
   committed row, so of two requests for the last seat exactly one matches. If nothing matches, the
   repository reads the event once only to explain _why_ (unknown, already started, or too few
   seats) and returns that reason.
2. **Price snapshot.** `unitPrice` is read from the very row that UPDATE locked, so the price is the
   one in force at that instant; `totalPrice = unitPrice x tickets` is exact `Decimal` arithmetic.
   Changing an event's price later never touches existing bookings.
3. **Cancel cannot double-return seats.** The status flip is a conditional UPDATE (`WHERE status =
'CONFIRMED'` and the event has not started) in the same transaction as the seat increment. Of
   two simultaneous cancels the second matches nothing, gives nothing back and answers 409.
4. **Database as the last line of defence.** `CHECK ("seatsAvailable" >= 0)`, a unique index on the
   event code and `ON DELETE RESTRICT` foreign keys mean that even a buggy code path cannot
   oversell, duplicate a code or delete booking history.
5. **Proven, not assumed.** `backend/tests/bookings/concurrency.test.ts` fires parallel HTTP
   requests at the real test database (for example 10 requests for 1 ticket on 5 seats: exactly 5
   succeed and seats end at 0). Because those tests passed on arrival, I checked they can fail by
   temporarily rewriting booking and cancel as read-then-write: both broken versions were caught.
   One honest finding: a plain 2-request double-cancel test never caught the broken cancel (0 of 10
   runs), while the 5- and 10-request variants did (10 of 10), so those carry the weight.

### Money and time

- **No floats.** `ticketPrice` is `Decimal(10,2)` in Postgres and travels as a string (`"49.99"`);
  `totalPrice` is `Decimal(20,2)`, wide enough for 2^31 tickets at the maximum price. The frontend
  does its arithmetic in whole paise with `BigInt` and formats with `Intl.NumberFormat("en-IN")`.
- **Times** are stored and sent as UTC ISO strings and shown in the viewer's local time with the
  zone abbreviation (`Sat, 14 Mar · 7:30 PM IST`).

## API reference

Base URL: `http://localhost:3000` locally, `https://event-ticket-booking-api-8r45.onrender.com` live.
All bodies are JSON. Ids are UUIDs. Prices are decimal strings. Dates are ISO 8601 in UTC.

**Auth**: send `Authorization: Bearer <token>` (a token comes from `POST /api/auth/login` and
expires after `JWT_EXPIRES_IN`, default 1 hour). Every route below needs it, except `/health`,
register and login. "Admin" means the token's role is `ADMIN`. Auth is checked before anything else,
so with no token you get 401 even on an unknown id.

**Error format**: every failure has the same shape.

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 148 seats left" } }
```

| Method & path                   | Auth  | Purpose                                                 |
| ------------------------------- | ----- | ------------------------------------------------------- |
| `GET /health`                   | none  | Liveness check: `{ "status": "ok" }`                    |
| `POST /api/auth/register`       | none  | Create a `USER` account                                 |
| `POST /api/auth/login`          | none  | Exchange credentials for a JWT                          |
| `POST /api/events`              | admin | Create an event                                         |
| `GET /api/events`               | user  | Upcoming events, soonest first                          |
| `GET /api/events/search`        | user  | Filter events                                           |
| `PUT /api/events/:id`           | admin | Partially update an event                               |
| `DELETE /api/events/:id`        | admin | Delete an event that has no bookings                    |
| `POST /api/events/:id/add-seats`| admin | Add seats to an event                                   |
| `POST /api/events/:id/book`     | user  | Book tickets                                            |
| `GET /api/bookings/me`          | user  | Your bookings, newest first                             |
| `POST /api/bookings/:id/cancel` | user  | Cancel your own booking                                 |

<details>
<summary>Request and response examples for every endpoint, and the error codes</summary>

Every example below was run against a local server to get the exact output (ids shortened).

### `POST /api/auth/register`

Body: `name` (required), `email` (valid, stored lowercase), `password` (at least 8 characters).
Always creates a `USER`.

```http
POST /api/auth/register
{ "name": "Asha Rao", "email": "asha@example.com", "password": "correct-horse-9" }
```

```json
201 { "id": "e33b4a35-…", "name": "Asha Rao", "email": "asha@example.com", "role": "USER", "createdAt": "2026-12-11T10:27:59.906Z" }
```

Errors: 400 `VALIDATION_ERROR`, 409 `EMAIL_ALREADY_EXISTS`. The password hash is never returned.

### `POST /api/auth/login`

```http
POST /api/auth/login
{ "email": "asha@example.com", "password": "correct-horse-9" }
```

```json
200 { "token": "eyJhbGciOi…" }
```

The token's payload is `{ userId, role }`. Errors: 400 `VALIDATION_ERROR`, 401 `INVALID_CREDENTIALS`
(the same message for an unknown email and a wrong password).

### `POST /api/events` (admin)

Body: `code` (trimmed, uppercased), `name`, `venue`, `category`
(`CONCERT` | `CONFERENCE` | `SPORTS` | `THEATRE`), `dateTime` (ISO 8601 with a zone),
`ticketPrice` (> 0, at most 2 decimals), `seatsAvailable` (whole number >= 0).

```http
POST /api/events
Authorization: Bearer <admin token>
{ "code": "rock-1", "name": "Rock Night", "venue": "City Arena", "category": "CONCERT",
  "dateTime": "2027-03-14T14:00:00Z", "ticketPrice": 499.5, "seatsAvailable": 100 }
```

```json
201 { "id": "2f6a0667-…", "code": "ROCK-1", "name": "Rock Night", "venue": "City Arena",
      "category": "CONCERT", "dateTime": "2027-03-14T14:00:00.000Z", "ticketPrice": "499.50",
      "seatsAvailable": 100, "createdAt": "2026-12-11T10:28:00.256Z", "updatedAt": "2026-12-11T10:28:00.256Z" }
```

Errors: 400 `VALIDATION_ERROR` (every bad field is listed in the message), 401, 403 `FORBIDDEN`,
409 `EVENT_CODE_EXISTS`.

### `GET /api/events` (user)

Upcoming events only (`dateTime` in the future), soonest first. Returns an array of the event
objects shown above. Errors: 401.

### `GET /api/events/search` (user)

Optional query parameters, all combined with AND: `name` and `venue` (partial, case-insensitive),
`category`, `minPrice` and `maxPrice` (inclusive, e.g. `10` or `10.50`), `dateFrom` and `dateTo`
(inclusive; `YYYY-MM-DD` means that UTC day, or give a full ISO datetime). Results are upcoming
only unless `dateFrom` is given. Blank parameters are ignored.

```http
GET /api/events/search?name=rock&category=CONCERT&maxPrice=600
```

```json
200 [ { "id": "2f6a0667-…", "code": "ROCK-1", "name": "Rock Night", "…": "…" } ]
```

Errors: 400 `VALIDATION_ERROR` (`minPrice > maxPrice`, `dateFrom > dateTo`, a bad category or a
malformed value), 401.

### `PUT /api/events/:id` (admin)

Partial update: send any of `code`, `name`, `venue`, `category`, `dateTime`, `ticketPrice`
(at least one). **`seatsAvailable` is refused with 400**: seats change only through `add-seats`
and bookings, so an admin can never overwrite a count that bookings depend on.

```http
PUT /api/events/2f6a0667-…
{ "ticketPrice": 550 }
```

```json
200 { "id": "2f6a0667-…", "ticketPrice": "550.00", "seatsAvailable": 100, "…": "…" }
```

Errors: 400 `VALIDATION_ERROR` (including a malformed id), 401, 403, 404 `EVENT_NOT_FOUND`,
409 `EVENT_CODE_EXISTS` (code taken by another event).

### `DELETE /api/events/:id` (admin)

`204` with no body. Errors: 400 (malformed id), 401, 403, 404 `EVENT_NOT_FOUND`, and
**409 `EVENT_HAS_BOOKINGS`**: an event that anyone has ever booked, cancelled bookings included,
cannot be deleted, because booking history matters more than removing the event.

### `POST /api/events/:id/add-seats` (admin)

```http
POST /api/events/2f6a0667-…/add-seats
{ "seats": 50 }
```

```json
200 { "id": "2f6a0667-…", "seatsAvailable": 150, "…": "…" }
```

Errors: 400 `VALIDATION_ERROR` (not a whole number >= 1, or the total would pass the 32-bit limit),
401, 403, 404.

### `POST /api/events/:id/book` (user)

Body: `tickets`, a whole number from 1 up to the seats left.

```http
POST /api/events/2f6a0667-…/book
{ "tickets": 2 }
```

```json
201 { "id": "3c6bd1b9-…", "userId": "e33b4a35-…", "eventId": "2f6a0667-…", "tickets": 2,
      "unitPrice": "550.00", "totalPrice": "1100.00", "status": "CONFIRMED",
      "bookedAt": "2026-12-11T10:28:00.424Z", "cancelledAt": null }
```

| Situation                                              | Response                                    |
| ------------------------------------------------------ | ------------------------------------------- |
| `tickets` not a whole number >= 1, or id not a uuid    | 400 `VALIDATION_ERROR`                      |
| More tickets than seats left, or sold out              | 400 `NOT_ENOUGH_SEATS` (seats unchanged)    |
| The event has already started                          | 409 `EVENT_ALREADY_STARTED`                 |
| Unknown event                                          | 404 `EVENT_NOT_FOUND`                       |

### `GET /api/bookings/me` (user)

Only your own bookings, newest first, each with the event's `name`, `venue` and `dateTime`.

```json
200 [ { "id": "3c6bd1b9-…", "userId": "e33b4a35-…", "eventId": "2f6a0667-…", "tickets": 2,
        "unitPrice": "550.00", "totalPrice": "1100.00", "status": "CONFIRMED",
        "bookedAt": "2026-12-11T10:28:00.424Z", "cancelledAt": null,
        "event": { "name": "Rock Night", "venue": "City Arena", "dateTime": "2027-03-14T14:00:00.000Z" } } ]
```

### `POST /api/bookings/:id/cancel` (user)

No body. Returns the cancelled booking (`"status": "CANCELLED"` and a `cancelledAt` time) and gives
the seats back.

| Situation                                              | Response                                    |
| ------------------------------------------------------ | ------------------------------------------- |
| Someone else's booking (admins included)               | 403 `FORBIDDEN`                             |
| Already cancelled                                      | 409 `BOOKING_ALREADY_CANCELLED`             |
| The event has already started                          | 409 `EVENT_ALREADY_STARTED`                 |
| Unknown booking                                        | 404 `BOOKING_NOT_FOUND`                     |
| Malformed id                                           | 400 `VALIDATION_ERROR`                      |

### Error codes

| Status | Code                                   | Meaning                                                           |
| ------ | -------------------------------------- | ----------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`                     | A body, param or query value is invalid; the message lists each.  |
| 400    | `INVALID_JSON`                         | The request body is not valid JSON.                               |
| 400    | `NOT_ENOUGH_SEATS`                     | More tickets requested than seats left (or sold out).             |
| 401    | `UNAUTHORIZED`                         | No token, or an invalid or expired one.                           |
| 401    | `INVALID_CREDENTIALS`                  | Wrong email or password.                                          |
| 403    | `FORBIDDEN`                            | Admin-only route as a `USER`, or cancelling someone else's booking.|
| 404    | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `ROUTE_NOT_FOUND` | The thing (or the route) does not exist.       |
| 409    | `EMAIL_ALREADY_EXISTS`                 | Registering an email that is taken.                               |
| 409    | `EVENT_CODE_EXISTS`                    | The event code is taken (codes are compared trimmed, uppercased). |
| 409    | `EVENT_HAS_BOOKINGS`                   | Deleting an event that has bookings.                              |
| 409    | `EVENT_ALREADY_STARTED`                | Booking or cancelling once the event has started.                 |
| 409    | `BOOKING_ALREADY_CANCELLED`            | Cancelling twice.                                                 |
| 413 / 415 | `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_CHARSET`, `UNSUPPORTED_ENCODING` | Body-parser refusals.                  |
| 500    | `INTERNAL_ERROR`                       | Anything unexpected. Logged on the server; the transaction rolls back. |

</details>

## Local setup

<details>
<summary>Step-by-step setup for the backend and frontend</summary>

Needs **Node 24** (what CI and Render run; the repo sets no `engines` field and older versions were
not tried), **Docker** (for Postgres) and npm. These steps were run from a fresh `git clone`.
The backend and the frontend each need their own terminal, and every `cd` below starts from the
repository root.

```bash
git clone https://github.com/princejsps12-ux/event-ticket-booking.git
cd event-ticket-booking
docker compose up -d            # dev DB on :5434, test DB on :5435
```

### Backend

Terminal 1, from the repository root:

```bash
cd backend
cp .env.example .env            # the defaults match docker-compose; change JWT_SECRET for anything real
npm ci
npm run db:migrate              # apply migrations to the dev DB
npm run db:migrate:test         # apply migrations to the test DB (needed once, for the tests)
npm run db:seed                 # optional: creates the admin from .env (admin@example.com / change-me-admin-password);
                                # run again after changing ADMIN_PASSWORD to rotate that admin's password
npm run db:seed:demo            # optional: eight demo events; also `npm run db:seed:demo-admin`
npm run dev                     # http://localhost:3000/health
```

`.env.example` documents every variable: `DATABASE_URL`, `TEST_DATABASE_URL`, `PORT`, `JWT_SECRET`
(at least 16 characters), `JWT_EXPIRES_IN`, `BCRYPT_COST`, `CORS_ORIGIN` (the one frontend origin
allowed, no trailing slash) and the `ADMIN_*` seed values. `.env` is git-ignored.

### Frontend

Terminal 2, from the repository root, with the backend running. Its CORS allows exactly one origin, `CORS_ORIGIN`, which defaults to
`http://localhost:5173`, the port Vite uses.

```bash
cd frontend
cp .env.example .env            # VITE_API_URL=http://localhost:3000
npm ci
npm run dev                     # http://localhost:5173
```

The dev server uses `strictPort`: if 5173 is taken it fails instead of choosing another port (which
CORS would reject). To use another port, start the backend with a matching `CORS_ORIGIN`.

If port 3000 or 5173 is already in use on your machine, pick other ports and keep the three
settings consistent, for example:

```bash
PORT=3100 CORS_ORIGIN=http://localhost:5199 npm run dev    # backend, in backend/
# frontend/.env: VITE_API_URL="http://localhost:3100"
npx vite --port 5199                                       # frontend, in frontend/
```

`npm ci` may print `install-scripts` warnings about dependency scripts. They are harmless here: the
Prisma client is generated by the backend's own `postinstall` step.

Then sign in with the admin you seeded, or register a user in the app.

</details>

## Running the tests

| Where       | Command                    | What it does                                                              |
| ----------- | -------------------------- | ------------------------------------------------------------------------- |
| `backend/`  | `npm test`                 | Jest, `--runInBand`, against the real test DB (`ticket_test`, port 5435). |
| `backend/`  | `npm run test:coverage`    | The same with a coverage report.                                          |
| `backend/`  | `npm run check`            | Format check, lint, typecheck, tests; stops at the first failure.         |
| `frontend/` | `npm test`                 | Vitest + React Testing Library; MSW fakes the API, so no backend needed.  |
| `frontend/` | `npm run test:coverage`    | The same with a coverage report.                                          |
| `frontend/` | `npm run check`            | Format check, lint, typecheck, tests.                                     |

`npm run check` is the gate for a package and exactly what CI runs. The backend's tests reset the
database between tests and run serially. No hook runs the tests on commit, because it would block
the deliberately failing red commits.

Latest run (at commit `3d13d1f`): **621 tests, all passing** (backend 346, frontend 275);
line coverage 98.8% backend and 99.3% frontend. Full numbers, with branches and functions, are in
[docs/test-report.md](docs/test-report.md).

CI (`.github/workflows/ci.yml`) runs the backend (a Postgres service, migrations, `check`) and the
frontend (`check`, build) as separate jobs on every push and PR to `main`, and uploads a coverage
report from each as an artifact.

## Deployment

<details>
<summary>Hosting, keeping the demo awake, and the daily reset</summary>

`render.yaml` defines the API service: the build runs `prisma migrate deploy`, then the idempotent
seeds, so a failed migration fails the deploy and the previous version keeps serving.
`frontend/vercel.json` rewrites all routes to `index.html` so React Router URLs survive a refresh.
Secrets (`DATABASE_URL`, `ADMIN_*`) are set in the Render dashboard, never committed.

**Keeping it awake.** Render's free tier sleeps after about 15 idle minutes. An **UptimeRobot**
monitor pings `/health` every 5 minutes (the main defence), and `.github/workflows/keep-alive.yml`
pings it every 10 minutes as a **backup** (GitHub may delay or skip scheduled runs, and disables
them after 60 days without repository activity). If a request still takes over 5 seconds, the app
shows "Waking up the server, this can take up to a minute".

**Rotating the admin password.** The admin seed (run on every build) compares `ADMIN_PASSWORD` with
the stored hash and replaces the hash if they differ, only for the user with `ADMIN_EMAIL` and only
while that user is an `ADMIN`. So changing `ADMIN_PASSWORD` in the Render dashboard and redeploying
rotates it; a matching password changes nothing. The same step resets the public demo admin.

**Daily demo reset.** `.github/workflows/demo-reset.yml` posts to a Render deploy hook (repository
secret `RENDER_DEPLOY_HOOK`) at 03:00 IST. The build re-runs migrations and the idempotent seeds
while the old version keeps serving. The demo seed moves each demo event (matched by code) to a
fresh date and puts its seats back to the seeded value, unless a confirmed booking exists. Price
and other fields, events that reviewers create, and confirmed bookings are left alone: there is no
API to delete a booking, so the reset never does.

**Demo events:** well-stocked ones start 1 to 3 months after the last deploy, the sold-out and
nearly sold-out ones 2 to 4 weeks after it, at local IST times (concerts 7:30 PM, conferences
10:00 AM, sports 6:00 AM, theatre 8:00 PM).

</details>

## Design decisions

The reasoning behind the choices a reviewer may question. The longer account of how they came up,
including the mistakes, is in [docs/process-notes.md](docs/process-notes.md).

<details>
<summary>The reasoning behind the backend and frontend choices</summary>

**Backend**

- **Every events route is protected**, the list included, because the assessment marks Events as
  "(Protected)".
- **An event with bookings cannot be deleted, cancelled bookings included.** Booking history matters
  more than being able to delete the event. The `ON DELETE RESTRICT` foreign key is the enforcement,
  so there is no check-then-delete race; the API only translates the database's refusal (409).
- **Seats are protected.** Set once at creation, then only `add-seats` (atomic `+ n`) and bookings
  change them; `PUT` rejects the field. The one other writer is the demo reset
  (`EventRepository.restoreSeats`, used only by the seed script, never the API): it locks the event
  row, checks that no confirmed booking exists and writes the seeded count in one transaction.
- **403, not 404, for someone else's booking.** Ids are random UUIDs, so confirming that one exists
  leaks nothing useful, and a distinct 403 is clearer for clients. An unknown id is still 404.
- **A booking is judged at one instant.** The service passes its own clock reading to the
  repository as `bookedAt` / `cancelledAt`; that instant decides whether the event has started and
  is the stored timestamp, so tests can fix the clock.
- **Repositories report outcomes, not HTTP errors.** After a review pass found business rules
  duplicated across the repository and the service, and repositories throwing HTTP-shaped errors,
  repositories now return a reason (`{ ok: false, reason }`) and the service maps it to an
  `AppError`. The atomic `WHERE` clauses stay in the repository on purpose: they _are_ the
  concurrency guarantee.
- **Codes are canonical.** Trimmed and uppercased before saving and before the uniqueness check, so
  `con-1` and ` CON-1` are the same event; the unique index is the final arbiter.
- **Hand-written CORS** (one origin, a handful of headers) instead of the `cors` package, because
  `CLAUDE.md` says to ask before adding a dependency. There is no `Allow-Credentials`: auth is a
  bearer header, never a cookie.
- **Roles live in the token**, so a demoted admin keeps access until the token expires (1 hour by
  default). There is no revocation.

**Frontend**

- **Money is never a float**: prices stay decimal strings, totals use `BigInt` paise.
- **Max 10 tickets per booking is a frontend-only UX limit** (`MAX_TICKETS_PER_BOOKING`); the
  backend allows up to the seats left.
- **Filters live in the URL** (`/?category=CONCERT&maxPrice=2000`) and run on Search, not on every
  keystroke (no debounce, no request per character). Date filters are sent as exact instants for
  the start and end of the user's local day, because the backend reads a bare `YYYY-MM-DD` as a UTC
  day.
- **The role comes from decoding the JWT payload (unverified).** It only decides what the UI shows;
  the server checks every request. A 401 anywhere ends the session and returns to sign-in.
- **The token is kept in `localStorage`** behind a `TokenStorage` interface. XSS exposure is the
  trade-off; it expires after an hour.
- **Cancel is offered only when it can work** (confirmed booking, event not started); otherwise the
  ticket says why. Cancelling asks first in an accessible dialog (focus trapped, Escape closes,
  focus returned) and shows the server's error inside it.

</details>

## TDD process

The rule (see [CLAUDE.md](CLAUDE.md)): never write production code before its test. Each behaviour is
three kinds of commit:

1. **Red**: a `test:` commit with a failing test, run first to confirm it fails on an _assertion_.
2. **Green**: a `feat:` (or `fix:`) commit with the minimum code to pass. A green commit never edits
   anything under `tests/`.
3. **Refactor**: a `refactor:` commit, only when cleanup was needed, with the suite green before and
   after.

At commit `12a628d` the history has 224 commits: 92 `test:`, 79 `feat:`, 12 `refactor:`, 2 `fix:`,
19 `docs:`, 18 `chore:` and 2 `style:`. Read it with `git log --reverse --oneline`. Pairs worth
opening:

- Booking more tickets than seats left: red [`8c0abf0`](https://github.com/princejsps12-ux/event-ticket-booking/commit/8c0abf0) then green
  [`2a4b8b5`](https://github.com/princejsps12-ux/event-ticket-booking/commit/2a4b8b5).
- Cancelling your own booking: [`f461a09`](https://github.com/princejsps12-ux/event-ticket-booking/commit/f461a09) then
  [`75b2e4f`](https://github.com/princejsps12-ux/event-ticket-booking/commit/75b2e4f).
- A refactor with tests first: [`b31cbbc`](https://github.com/princejsps12-ux/event-ticket-booking/commit/b31cbbc) (red) then
  [`0574438`](https://github.com/princejsps12-ux/event-ticket-booking/commit/0574438), where the booking repository starts reporting why a booking
  was refused.
- The IST start times: [`cd36c92`](https://github.com/princejsps12-ux/event-ticket-booking/commit/cd36c92) fails with `"19:30"` expected, `"09:30"`
  received; [`c248a34`](https://github.com/princejsps12-ux/event-ticket-booking/commit/c248a34) fixes it.

During a review pass I asked Claude Code to export each red commit's tree and run only the tests it
added: all 37 red commits at that point (backend only) failed, 31 on an assertion and 6 only on
"Cannot find module", which is the first deviation below. It also ran the whole suite at each of
the 59 non-red commits that have tests, and all passed.

### Where I deviated

<details>
<summary>Every departure from strict red-green, with hashes</summary>

No red-green history of this size is perfect. Everything below is written down, with commit hashes,
in [docs/process-notes.md](docs/process-notes.md), and none of it was hidden by rewriting pushed
history.

- **Test-after commits (8 in the backend).** Tests that passed on arrival, so they were never red:
  the password-leak guard, every-filter-combines, the service unit tests written after the
  services, exact totals, the DB-level negative-seats check and the concurrency tests. For the two
  that mattered most (password leak, concurrency) the test was shown to fail by temporarily
  breaking the code: a mutation check, not a red commit.
- **Schema first, test later (3 commits).** The User, Event and Booking models and migrations were
  committed before a test needed them. I then added a rule to `CLAUDE.md`: a schema change comes
  after a failing test that needs it.
- **Weak reds (5 commits, plus one partly).** A red test that failed only on "Cannot find module"
  rather than an assertion. Rule added: create an empty stub first.
- **Green commits that touched `tests/` (6 commits).** Mostly growing a shared fake, plus one
  strengthened assertion. Rule added: everything a test needs goes in the red commit.
- **Trailer spacing (34 commits).** One empty line before the `Co-authored-by` trailer instead of
  the two `CLAUDE.md` asks for. The trailer is still parsed by git; I kept the history rather than
  rewrite it. Cause found: git's default cleanup collapses blank lines, so later commits use
  `--cleanup=verbatim`.
- **Frontend.** Eight red commits also contained tests that passed against the stub; one green
  commit was amended before pushing (a type error a failed typecheck did not stop); two `style:`
  commits and the `chore:` scaffolding, CI and deployment commits have no red test (CI itself going
  green is their check).
- **Red commits were not run in CI.** CI was added after the app was feature-complete, so most
  red and green commits never ran in it, and later red/green pairs were pushed together so CI ran
  only on the tip. A red commit pushed alone would fail CI by design.

</details>

## Known limitations
<details>
<summary>Backend, frontend and deployment limitations</summary>

Backend (the first two were reproduced against the test database; each answers 500
`INTERNAL_ERROR` and the transaction rolls back, so nothing is corrupted or half-written):

- **A valid token for a user that no longer exists** makes `POST /api/events/:id/book` fail on the
  `Booking.userId` foreign key. Acceptable for now: no endpoint deletes users, so a token can only
  outlive its user through a manual database change.
- **Cancelling when an event's `seatsAvailable` is already the 32-bit maximum (2,147,483,647)**
  overflows the seat increment. It would take an admin adding about two billion seats to one event.
- **No refresh tokens or revocation**, no rate limiting and no security-header middleware (none of
  those packages are dependencies). Tokens last one hour.
- **No pagination** on the event list or search, and no "get one event" endpoint.
- **No payments, emails or seat maps.** A booking is a count of tickets, not a specific seat.

Frontend and deployment:

- **The edit form finds its event in the upcoming list**, and the admin page lists upcoming events
  only, so events that have already started cannot be edited, deleted or given seats from the UI.
- **A 403 on an admin action cannot be reached by clicking** (the UI and the server read the role
  from the same token); its message is covered by tests only.
- **Render's free tier sleeps.** The UptimeRobot monitor, the GitHub keep-alive backup and the
  "waking up" notice soften it, but the first request after a long idle (or a deploy) can still
  take up to a minute.
- **The daily reset is best effort.** It needs the deploy-hook secret and a scheduled GitHub run
  that may be delayed. It leaves confirmed bookings (and the seats they hold) and reviewer-created
  events alone, so a booking someone forgets to cancel keeps its seats until it is cancelled.
- **Coverage is not 100%.** The uncovered lines are listed in [docs/test-report.md](docs/test-report.md).

</details>

## My AI usage

I used two AI tools, in different roles, and every AI-assisted commit carries the trailer
`Co-authored-by: Claude <noreply@anthropic.com>` (I checked all 224 commits that existed at `12a628d`).

**Tools**

- **Claude Code (Sonnet 5.5, Medium and High effort)** did the coding in my repository: the tests,
  the production code, the commits, the CI and deployment config, and the live click-through
  scripts.
- **Claude (claude.ai chat, Opus 5.5 and Sonnet 5.5)** was my planning partner. It read the assessment and the talk, planned
  the pipeline and the stack, and helped me draft many of the instructions and follow-ups I then
  gave Claude Code. I reviewed each decision before sending it.

The eight Claude Code sessions are in [prompts/](prompts/README.md) exactly as saved (JSON Lines),
with only secrets and local paths redacted; the planning chat link is listed there too.

**How I used them**

Many of the decisions below were first suggested or worded by my planning chat; my part was choosing which to adopt, checking Claude Code's answers, and approving each step.

- **I set the rules first.** My first instruction had it write `CLAUDE.md` (strict
  red-green-refactor, the layers, the error format, the commit trailer, "explain why, and stop and
  ask before big decisions"). More rules were added as the process slipped (stub-first reds,
  nothing test-related in green commits, no schema before a failing test).
- **Plan, then approve.** For the big pieces (auth, events, bookings, the frontend) I asked Claude
  Code for its planned test cases, and for a question or a design choice to challenge, and made it
  wait for me before the first red commit.
- **Keeping the events endpoints protected.** The assessment marks all Events routes "(Protected)",
  so my events brief said nothing under `/api/events` is public, the list included. Later, Claude
  Code's own review flagged "every `GET /api/events` route requires login" as a judgement call a
  reviewer might question; I decided to keep it, and asked for it to be recorded in the README.
- **Blocking delete when an event has bookings.** I asked a direct question first: should deleting
  an event that already has bookings be blocked? Claude Code recommended blocking, enforced by a
  foreign key with `ON DELETE RESTRICT` instead of a check-then-delete (which has a race). I
  approved, deferred it until bookings existed, and later agreed with its point that a _cancelled_
  booking should still block the delete.
- **Decimal for money.** I specified `Decimal`, not float, in the event model, and Claude Code
  carried it through: prices as strings end to end, a wider `Decimal(20,2)` for the booking total
  (it proposed that and I accepted), and `BigInt` paise arithmetic in the frontend.
- **Concurrency tests and mutation checks.** Concurrency is the part I cared about most, so I
  required one conditional UPDATE instead of read-then-write and tests with parallel requests.
  Claude Code proposed the mutation check (temporarily rewrite booking and cancel as read-then-write
  and make sure the tests fail), and I told it to keep it. The check showed that the 2-request
  double-cancel test was too weak, so the 5- and 10-request variants carry the guarantee.
- **A review before the frontend.** I asked Claude Code to grade the finished backend as a strict
  reviewer would. It found rules duplicated between the repository and the service, repositories
  throwing HTTP-shaped errors, and missing docs; I chose which fixes to do and they went in as
  proper red-green pairs.
- **The IST bug, twice.** First, a frontend page test failed because `en-US` formatting prints
  Indian time as `GMT+5:30` instead of `IST`; Claude Code fixed it red-first (`b7d09e9`, `c4207a4`).
  Later, after deploying, its own click-through report pointed out that demo events started at
  arbitrary times such as 9:18 AM IST. I asked for realistic times, test-first (`cd36c92`,
  `c248a34`).

**Reflection**

_What AI sped up._ Almost everything mechanical: scaffolding, Prisma and zod boilerplate, the long
tail of edge-case tests, the ticket-stub UI, CI and deployment config, and scripting the
screenshots. The 224 commits up to `12a628d` span about 14 hours of wall-clock time on 11
December (01:55 to 15:46 IST).

_Where it made mistakes that tests or review caught._

- A green commit with a TypeScript error: Claude Code chained its commands with `;`, so the failed
  typecheck did not stop the commit. I amended it before pushing, and every later commit ran behind one gate script.
- A red test of its own was wrong (it asserted a single `status` element while the list was still
  loading); the failing green exposed it and the fix went in as its own `test:` commit.
- Weak reds, tests written after the code, schema before tests and green commits touching tests
  (all listed above) were process slips made under my rules. They surfaced in the review passes I
  asked for, not in the moment, and each became a rule in `CLAUDE.md`.
- Claude Code's live click-through scripts failed twice on timing and left five cancelled bookings
  and a stray test event in the live database. It reported this itself; the bookings were removed
  with one SQL transaction that rolls back unless it deletes exactly those five rows, and the stray
  event was deleted. The final screenshot retake had the same kind of timing slips, which is why it
  used a separate throwaway account and cancelled its own leftover bookings.
- The `GMT+5:30` and odd-start-time problems above were wrong assumptions about time zones that
  nothing in the first design questioned.

_What I would do differently._ Write the stub-first and no-test-in-green rules on day one instead of
discovering them in review. Set up CI and the single `check` script before the first feature, not
after the app was feature-complete. Decide the time-zone display and the demo-data dates at design
time. And ask for the verification pass earlier: exporting each red commit and re-running the suite at
each green one is what showed which reds were weak.

_What I would not claim._ The tests prove the behaviour they check; they do not prove the code is
right everywhere (see the coverage notes and known limitations). Claude Code wrote the code; my part
was the instructions, the decisions and the approvals described above.

## Project docs

- [CLAUDE.md](CLAUDE.md): the rules every AI session worked under.
- [docs/process-notes.md](docs/process-notes.md): the running, honest list of process deviations.
- [docs/test-report.md](docs/test-report.md): test counts and coverage.
- [prompts/README.md](prompts/README.md): the AI chat logs and what each session did.
