# Menuto

**Instant menus. Zero hassle.**

Menuto lets a restaurant build a digital menu and share it with a QR code in
minutes. The code never changes — the menu behind it can be edited anytime, with
no reprinting.

## Tech

- **Next.js 15** (App Router, Server Components) + **React 18**
- **Tailwind CSS** + **shadcn/ui**
- **Supabase** — Postgres, Auth (passwordless email link), Row Level Security
- Server-side **QR code** generation (`qrcode`)

No ORM, no database connection string, no local database. The app talks to
Supabase with just a URL and a public key.

## Getting started

1. Install dependencies (already done in Codespaces):
   ```bash
   npm install
   ```
2. Follow **[SETUP.md](./SETUP.md)** to create a Supabase project and paste in two
   keys. ~10 minutes, mostly clicking.
3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 (or the forwarded port in Codespaces).

## Project layout

```
app/
  page.tsx                 Marketing landing page
  login/                   Passwordless sign-in
  auth/                    Sign-in link callback + sign-out routes
  dashboard/               Authenticated area (create menus, add items)
    menus/[id]/            Menu editor + QR code
  m/[menuId]/              Public customer-facing menu (server-rendered)
  api/qr/[menuId]/         PNG QR code for a menu
lib/supabase/              Supabase client helpers (browser / server / middleware)
lib/org.ts                 "Which restaurant does this user belong to?"
schema.sql                 Database setup — paste into Supabase SQL Editor
middleware.ts              Refreshes the session, guards /dashboard
docs/                      The original prototype, kept for reference
```

## Status

This is an early rebuild. Working today: sign-in, menu CRUD, public menu, QR codes,
raw view logging. Not yet built: billing, teams, branding, analytics UI, custom
domains. See the bottom of [SETUP.md](./SETUP.md).
