# Save the Date visualizer

The couple's private page: the guests' addresses sent through the Save the Date
(`../website-save-the-date`), read from the Supabase `guests` table. A password, then the list
with its count, a search, an export (CSV, for address labels) and the deletion of an entry.

## Setup

1. Copy `.env.example` to `.env.local` and fill it:
   - `SUPABASE_URL`, `SUPABASE_SECRET_KEY`: the same as the Save the Date's.
   - `ADMIN_PASSWORD`: the couple's password, long (several words).
   - `SESSION_SECRET`: 32 random characters or more (`openssl rand -base64 32`).
2. `npm install`, then `npm run dev`.

## Deploy (Vercel)

A second Vercel project on the same repository, with **Root Directory**
`save-the-date-visualizer`, and the four variables above in its Environment Variables.
Changing `SESSION_SECRET` logs everyone out.

## How it is protected

- The session is a cookie (httpOnly, 7 days) holding its expiry, signed with `SESSION_SECRET`.
- `lib/guests.ts` is the only access to the data, and checks the session itself on every call:
  the page, the deletion (Server Action) and `/export` (Route Handler) all go through it.
- The Supabase secret key stays on the server (`server-only`). Pages are not indexed.
- A wrong password waits a second before answering; use a long password all the same.
