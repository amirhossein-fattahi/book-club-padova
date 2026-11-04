# Circolo del Libro — book clubs in Padova

A bilingual English/Italian platform for discovering book clubs, choosing a
scheduled session and requesting to join. Narrators can propose a book for a new
group. The catalogue contains the real books, narrators and session details that
the organizer supplies; it does not publish sample events or invented availability.

**Platform publication:** the organizer requested publication on 4 November 2026
to review the new design before adding the books. The catalogue is initially
empty; real books and session details can be added through `data/groups.ts` as
they are ready. A push to `main` deploys automatically. Session registrations
require the database update described in `DEPLOY.md`.

**Storage verified on 4 November:** the session-registration update is applied
to the existing Supabase project. Live reader updates and narrator proposals save
successfully, and the public health check reports registration open. Existing
records were backed up privately and compared unchanged after the migration;
technical test entries are marked withdrawn.

- Website: [book-club-padova.vercel.app](https://book-club-padova.vercel.app)
- Repository: [amirhossein-fattahi/book-club-padova](https://github.com/amirhossein-fattahi/book-club-padova)
- Hosting and database setup: [DEPLOY.md](DEPLOY.md)
- Add books and sessions: [ADD_BOOK_CLUBS.md](ADD_BOOK_CLUBS.md)
- Publication checklist: [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md)
- Historical launch review: [REVIEW_AND_LAUNCH_PLAN.md](REVIEW_AND_LAUNCH_PLAN.md)

## What is included

- English and Italian pages and a language switcher.
- A book-club catalogue with narrator, language, venue, cost and session schedule.
- Join requests tied to the selected group and session. The same reader can
  request different sessions without creating duplicates for the same session.
- Book proposals from prospective narrators, who can propose more than one book.
  Equivalent title/author proposals from the same email are deduplicated. Readers
  who have not chosen a session can request updates about new groups.
- Server validation, duplicate handling, honeypot and a persistent database rate
  limiter. Cloudflare Turnstile can be enabled with a matched pair of keys.
- Durable storage in Supabase once configured. Public forms remain unavailable
  when production storage is not healthy or no effective organizer email is set.
- Optional organizer alerts through Resend. These do not email the applicant or
  replace the organizer's follow-up work.
- Privacy/contact information and QR assets in `public/qr-code.{svg,png}`.

The main visitor journey is browse → choose a session → request to join. The
organizer confirms attendance personally; submitting a request does not allocate
a seat automatically. Narrator proposals are reviewed before becoming public
book clubs. Group listings must include the agreed book, narrator, place and
future session times before publication.

## Run locally on Windows

Install Node.js 22 or newer. Open PowerShell in this folder and run:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Open <http://localhost:3000>. `start.ps1` also starts the development server and
stops if first-time dependency installation fails. After pulling dependency
changes, run `npm ci` again to match `package-lock.json`.

Edit `.env.local` before testing forms. `NEXT_PUBLIC_CONTACT_EMAIL` can override the
confirmed public organizer email defined in `lib/site.ts`. Leave both Supabase values blank to use
**development-only** `.data/registrations.json` storage. This file contains personal
data and is ignored by Git. To test durable storage, fill in the Supabase URL and
server-only secret after applying `supabase/schema.sql`.

`npm run build` followed by `npm start` runs production mode. Production never uses
local JSON as its registration database. Do not advertise a local development
server as the public signup website.

## Environment variables

Copy `.env.example` for the complete list. Local changes require a server restart;
Vercel changes require a fresh deployment.

| Variable | Use |
|---|---|
| `SUPABASE_URL` | Required for public storage; project URL, without `/rest/v1`. |
| `SUPABASE_SERVICE_ROLE_KEY` | Required server-only Supabase secret/service-role key. Never use a public/anon key here. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional override for the public organizer inbox in `lib/site.ts`, also used for privacy requests. |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical website URL for metadata. |
| `RESEND_API_KEY`, `NOTIFY_EMAIL` | Optional organizer email alerts; both are needed. |
| `NOTIFY_FROM` | Optional Resend sender on a verified domain. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Optional CAPTCHA; set both or leave both blank. |
| `TURNSTILE_EXPECTED_HOSTNAME` | Optional extra token check; hostname only. |
| `RATE_LIMIT_SECRET` | Optional separate random HMAC secret; otherwise derived from the server-only Supabase key. |

Only `NEXT_PUBLIC_` values are intended to be public. Never put API secret keys in
those variables or commit `.env.local`.

## Verify changes

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm audit
```

`npm run check:storage` checks the configured Supabase registrations schema and
rate limiter without creating registrations or printing personal records. It
loads local environment files through Next's environment loader. A failed check
must be fixed before publication; successful storage health alone does not
prove a complete form submission.

Before publication, test both languages and clearly labelled join/proposal
submissions using an organizer-controlled email. Verify the selected group and
session in Supabase, including a duplicate request and a second session for the
same reader. Test error states and keyboard/mobile access. See
[DEPLOY.md](DEPLOY.md) for the migration and release checks.
The GitHub checks workflow runs lint, type checks, tests and a production build.

## Maintaining registrations

Readers choose a club and session through `/groups`; narrator proposals use
`/facilitator`. Open Supabase → Table Editor → `registrations`. A session join
request has `group_id` and `session_id`; new-group update requests and narrator
proposals leave these fields blank. Narrator proposals are distinguished by their
book title and author, so the same person can propose multiple books. One
organizer should check this table daily,
respond individually and maintain contact/status notes privately. A narrator
proposal does not create a public group automatically. Only publish a venue after
its owner agrees to the arrangements.

Check storage before sharing the site and during registration. Review the current
Supabase Free plan's inactivity and backup conditions before publishing; keep
private exports and follow the site's six-month registration retention policy.
The organizer reviews records monthly and deletes expired or requested records,
including copies in exports. This is an organizer task, not an automatic deletion
job. See
[Supabase's plan details](https://supabase.com/pricing).

Old `group_signups` and `facilitator_applications` tables are preserved by the
additive schema updates. New submissions go to `registrations`; inspect
legacy tables separately if the previous version received real submissions.

## Content and QR codes

Add the real books and sessions in `data/groups.ts`, following
[ADD_BOOK_CLUBS.md](ADD_BOOK_CLUBS.md). Edit both `messages/en.json` and
`messages/it.json` when changing wording. Pages live under `app/[locale]`.
Confirm event facts before adding them to the site;
remove an event promptly if it is cancelled. Revisit the privacy page if the
organizer, data use, processors or retention policy changes.

Regenerate the QR when the public URL changes, then scan the actual printed code:

```powershell
node scripts/generate-qr.mjs "https://book-club-padova.vercel.app/it"
```

The app uses Next.js 15, React 19, next-intl 4, Tailwind 3 and Supabase. Security
resolutions in `package.json` update Next's older PostCSS dependency, Sharp's native
image libraries and Tailwind's selector parser without migrating Tailwind to v4.
Recheck these overrides during dependency updates and verify the resulting build
and rendered pages before deployment.

Release verification on 4 November 2026 updates Next.js and its matching ESLint
configuration to 15.5.29, including the current compatible security fixes. See
[the official release](https://github.com/vercel/next.js/releases/tag/v15.5.29).
The production audit reports zero known vulnerabilities, and clean-install
lockfile checks pass with both npm 10 and npm 11.

Historical dependency verification on 12 October 2026: `npm ci` completed and
`npm audit --omit=dev` reported zero vulnerabilities. The full audit reported
seven high-severity entries stemming from one `braces` stack-exhaustion advisory
in the development lint/CSS tool chain
([GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)).
Build patterns are controlled by this repository; the public forms do not feed
patterns into these tools. The audit fixes suggested at that time either downgrade
the Next lint configuration or migrate Tailwind to v4. Keep untrusted patterns
out of the build tools and review a compatible upstream patch when available;
do not run `npm audit fix --force` as a launch shortcut. Recheck the audit after
dependency updates.
