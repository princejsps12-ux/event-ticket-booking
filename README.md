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

## TODO

- API reference
- Design decisions
- AI usage notes
- Frontend setup
