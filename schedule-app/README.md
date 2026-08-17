# Our Schedule

A tiny shared schedule for two people in different timezones. Every time is
stored in UTC and displayed converted into each person's own local timezone.

## 1. Set up Supabase

1. Go to https://supabase.com, create a free account and a new project.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it.
   This creates the `profiles` and `events` tables.
3. Go to **Authentication > Users** and manually add two users (one for you,
   one for your friend) with email + password.
4. Go to **Table Editor > profiles** and add one row per person:
   - `id`: copy the matching user's ID from Authentication > Users
   - `name`: e.g. "Alex"
   - `timezone`: an IANA timezone name, e.g. `America/Toronto` or `Asia/Kolkata`
     (full list: https://en.wikipedia.org/wiki/List_of_tz_database_time_zones)
5. Go to **Project Settings > API** and copy the **Project URL** and
   **anon public key** — you'll need these next.

## 2. Run the app locally

```bash
npm install
cp .env.local.example .env.local
```

Open `.env.local` and paste in your Supabase URL and anon key.

```bash
npm run dev
```

Visit http://localhost:3000, sign in with one of the accounts you created,
and try adding an event.

## 3. Deploy for free

1. Push this project to a new GitHub repository.
2. Go to https://vercel.com, sign in with GitHub, and import the repo.
3. In the Vercel project settings, add the same two environment variables
   from your `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Deploy. Share the resulting URL with your friend and have them sign in
   with their account.

## How the timezone handling works

- When you add an event, you pick a date/time in your own local time. The
  browser converts it to UTC before saving (`new Date(value).toISOString()`).
- When displaying an event, it's converted back into each viewer's local
  timezone using the browser's `Intl`/`Date` APIs — your own local time
  automatically, and your friend's time using the `timezone` stored in
  their profile row.
- Nothing about "how long to keep data" needs deciding right now — event
  storage at this scale (two people) will stay tiny for years, so nothing
  is auto-deleted. You can always add a cleanup step later if you want.

## Adding features later

Good next additions, roughly in order of effort:
- Editing existing events (currently you can only add/delete)
- Recurring events (e.g. "every Tuesday")
- Email or browser notifications before an event starts
- A calendar-grid view instead of a list
