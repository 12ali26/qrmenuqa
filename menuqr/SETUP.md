# Menuto — setup

Most of this is **already done** for the current Supabase project
(`bqqfgctzipzsnxqsghlq`). Here's the state and the one step left for you.

| Step | Status |
| --- | --- |
| 1. Supabase project created | ✅ done |
| 2. Database tables + security rules created | ✅ done (from `schema.sql`) |
| 3. Project URL + key added to `.env.local` | ✅ done |
| 4. Allow the sign-in link to redirect back | ⬜ **you do this** |
| 5. Run it | ⬜ **you do this** |

---

## Step 4 — Allow the sign-in link to redirect back

Menuto signs people in with a link emailed to them. Supabase needs to know which
addresses that link is allowed to return to. This page is **not** blocked on the
free plan.

1. In Supabase, open **Authentication** → **URL Configuration**
   (left sidebar, under CONFIGURATION).
2. Set **Site URL** to:
   ```
   http://localhost:3000
   ```
3. Under **Redirect URLs**, click **Add URL** and add both of these (one at a time):
   ```
   http://localhost:3000/**
   https://*.app.github.dev/**
   ```
   The second line lets sign-in work when you preview from GitHub Codespaces.
4. Click **Save**.

That's it — **no email template editing needed.** Menuto works with Supabase's
default sign-in emails.

---

## Step 5 — Run it

In the terminal:

```bash
npm run dev
```

Open the site → **Get started** → type your email → open the link that arrives in
your inbox (on this same device). You'll land on the dashboard, where you can name
your restaurant, create a menu, add items, and get a QR code.

> **Previewing from Codespaces instead of localhost?**
> In `.env.local`, change `NEXT_PUBLIC_SITE_URL` to your Codespaces URL
> (the `...-3000.app.github.dev` one), and in Step 4 set **Site URL** to that same
> URL. The sign-in email link has to point at wherever you're actually browsing.

---

## What works now

- Passwordless sign-in (email link)
- Create your restaurant, create menus, add/remove items, publish/unpublish
- Public menu page at `/m/<menu-id>` that customers see
- A downloadable QR code per menu that always shows the latest version
- Every scan recorded in the `menu_views` table (dashboard charts come later)

## Not built yet

Billing / paid plans, team members, item photos, custom branding, the analytics
dashboard UI, custom domains.

---

## Starting over on a brand-new Supabase project?

1. Create the project at supabase.com.
2. **SQL Editor** → new snippet → paste all of `schema.sql` → **Run**.
3. **Project Settings → API**: copy the **Project URL** and the **Publishable key**
   (`sb_publishable_...`) into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Do Step 4 above.
5. `npm run dev`.
