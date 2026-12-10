# Event Ticket Booking System

Full-stack take-home for Incubyte, built with strict TDD (red -> green -> refactor in git history).

> Work in progress. Full documentation will be added at the end.

## Structure

- `backend/` - Node, TypeScript, Express, PostgreSQL, Prisma, Jest, Supertest
- `frontend/` - React, Vite, Tailwind, Vitest, React Testing Library (not started)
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
| `DELETE /api/events/:id`         | admin    | 204 with no body. Unknown id 404.                                |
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
- **Deleting an event with bookings will be blocked** (409) once bookings exist: sold tickets must
  not vanish. That lands with the bookings feature, with a foreign key using `onDelete: Restrict`
  so the database enforces it even under races. Until then `DELETE` is a plain delete.

## TODO

- API reference
- Design decisions
- AI usage notes
- Frontend setup
