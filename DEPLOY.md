# Deploy the book-club catalogue and registrations

Use this guide to configure Supabase and deploy the book-club platform. The
public website can be viewed without a database, but production registration
forms are enabled only after durable storage passes its health check and a public
organizer email is configured. A stored join request identifies the selected club
and session; the organizer confirms attendance personally. A narrator proposal
does not automatically create a public group.

**Weekly group release, 28 December 2026** — The existing production database
has the session upgrade and `supabase/migrations/20261228_weekly_signup.sql`.
For a previous installation, apply the weekly migration after the session
upgrade. For a fresh installation use `supabase/schema.sql` alone. Vercel
automatically deploys pushes to `main`.

The Live registration health workflow checks the public health endpoint
three times daily. Inspect failed runs in GitHub Actions and restore a paused
database in Supabase before announcing signups. Monitoring cannot guarantee
uptime. On a Turnstile failure visitors can retry or contact the organizer.
Never disable server verification to submit a failed challenge.

**Completed on 4 November 2026:** the session migration was applied to the
existing project after saving a private backup outside the repository. All 11
pre-upgrade records were compared unchanged afterward. A live reader update and
a narrator book proposal were saved and then marked withdrawn as labelled tests.
`/api/health` returns HTTP 200 with `registrationOpen: true`; public database
clients cannot read the registration table. Organizer-alert delivery remains
unverified. The upgrade instructions below are retained for future recovery.

**Historical verification, 12 October:** the existing Supabase project was
resumed and the original migration applied. Both earlier interest forms saved
correctly. The 7 legacy reader records and 1 facilitator application were
preserved, and two labelled test records were marked `withdrawn`. This is not a
current health check or verification of the new session fields.

## Upgrade the existing project before deploying this revision

1. Export the existing registration tables privately before changing the schema.
   Keep the exports outside this repository and never upload them to GitHub.
2. In the existing project's SQL Editor, run the complete
   `supabase/migrations/20261022_group_sessions.sql`. The original 11 October
   migration must already be present. For a fresh project, use the complete
   `supabase/schema.sql` instead.
3. The upgrade adds `group_id` and `session_id` with blank defaults for existing
   rows. It replaces the broader email/role uniqueness rule with email/role/group/
   session uniqueness, so a reader can join multiple sessions. Narrator proposals
   also include the normalized book title and author in their duplicate identity,
   allowing one narrator to propose several books. The upgrade preserves existing
   records and private table permissions.
4. Run `npm run check:storage` with the intended environment. The updated health
   check requires the session columns and index; do not deploy around a failure.
5. Complete the release checks and deployment steps below. Keep the same working
   project, URL and keys; this update does not require another Supabase account.

## 1. Restore an existing Supabase project or create one

1. Open the [Supabase dashboard](https://supabase.com/dashboard) using the account
   that owns the project. Check the project status before changing any keys.
2. If it is paused, use the dashboard's restore/resume action and wait until the
   project is available. If recovery is unavailable, follow the recovery options
   shown there or create a replacement project. Keep the old project until any
   data recovery is resolved; a new project does not recover old registrations.
3. For a new project, choose the Free plan, a strong database password and an EU
   region. Save the password in your password manager.
4. In SQL Editor, create a query, paste the **complete current**
   `supabase/schema.sql`, then run it. This additive script can be rerun; it creates
   `public.registrations`, a private persistent rate limiter and the storage-health
   function. It keeps legacy signup/application tables.
5. Copy the project URL from the project's Connect dialog or Data API settings.
   Copy a server secret key from API Keys, or the legacy `service_role` key.
   The application accepts that server-side key in `SUPABASE_SERVICE_ROLE_KEY`.

A publishable/`anon` key is not the server key required here. Secret and
`service_role` keys bypass database row policies and belong only in server
environment variables. See [Supabase's API key guide](https://supabase.com/docs/guides/getting-started/api-keys).

Review the current [Supabase plan details](https://supabase.com/pricing), including
inactivity and backup conditions, and keep a private registration export. The
[backup guide](https://supabase.com/docs/guides/platform/backups)
explains manual backups. Keep exports outside the repository and delete them under
the same retention policy as the live records.

## 2. Connect the local project without exposing secrets

In PowerShell inside the repository:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Skip the copy if `.env.local` already exists; preserve its values. Edit the file
locally and set:

```dotenv
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR-SERVER-SECRET-KEY
NEXT_PUBLIC_CONTACT_EMAIL=YOUR-MONITORED-ORGANIZER-EMAIL
NEXT_PUBLIC_SITE_URL=https://book-club-padova.vercel.app
```

Replace the placeholders. The contact email and site URL are public. The Supabase
key is secret. Do not paste it into chat, browser-side code or screenshots.
The confirmed organizer email in `lib/site.ts` is used when the contact override
is blank; set the override if the organizer's inbox changes.

Run:

```powershell
npm run check:storage
```

This is a read-only check of the registrations schema and rate-limiter function.
It reports health/counts without printing names or email addresses and does not
submit a form. If it fails, check project availability, credentials and whether the
entire current schema ran successfully. Do not work around failure by allowing a
production JSON fallback.

For development without Supabase, leave both Supabase values blank and run
`npm run dev`. Submissions then stay in `.data/registrations.json` on this machine.
That development file is not the public website's database.

## 3. Configure Vercel and deploy

1. Open your existing Vercel project. If none exists, import the
   [GitHub repository](https://github.com/amirhossein-fattahi/book-club-padova).
2. Use the Next.js framework preset and repository root `./`. Select Node.js 22
   or newer in project settings.
3. In Settings → Environment Variables, set the Supabase URL, server key and
   `NEXT_PUBLIC_CONTACT_EMAIL` for **Production**. Set `NEXT_PUBLIC_SITE_URL` to
   your final public origin. Preview deployments need their own intended values;
   do not accidentally test against production records.
4. Deploy the current reviewed revision, or redeploy after editing environment
   values. Environment changes do not update an existing deployment. Public
   `NEXT_PUBLIC_` values are included at build time.
5. Open `/en` and `/it` on the resulting public URL. Check that registration is
   available. A successful build alone does not prove storage is configured.

With a Git integration configured for `main`, subsequent pushes to `main` deploy
automatically. Verify the deployment status and exact revision before sharing it.
You can use the existing `*.vercel.app` address. A custom domain is
optional; if added, update the public site URL and regenerate/scan the QR code.
Check provider plan limits and domain renewal pricing before buying anything.

## 4. Optional organizer email alerts

1. Create a Resend API key and set `RESEND_API_KEY` and `NOTIFY_EMAIL` in Vercel.
2. With the default `onboarding@resend.dev` sender, use the email belonging to your
   Resend account as the recipient. To send to other recipients, verify your own
   domain and set `NOTIFY_FROM` to an address on it. See
   [Resend's test-domain restrictions](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).
3. Redeploy. Test an organizer-controlled registration and check both Supabase and
   the organizer inbox/spam folder.

Alerts go to the organizer, not to the applicant. Email failures do not erase a
saved registration. Check `registrations` daily even when alerts are configured.
Review deployment logs for sanitized error categories if an alert is missing.

## 5. Optional Cloudflare Turnstile

The server's durable rate limiter and honeypot run without CAPTCHA. To add
Turnstile, create a widget for your production hostname, then set both
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` and redeploy. Add a custom
domain to the widget if you use one. `TURNSTILE_EXPECTED_HOSTNAME` can optionally
require that exact hostname in server verification (no `https://` or path).

Both keys blank is supported; a half-configured pair prevents registration. For
local/preview testing, use Cloudflare's test keys or add the appropriate allowed
hostname. Never expose the secret key as a public environment value.

`RATE_LIMIT_SECRET` is optional. If set, use a separate randomly generated secret
of at least 32 characters; if blank, the server derives the rate-limit HMAC key
from its Supabase secret. Rate-limit rows contain hashed identifiers, not raw
emails or IP addresses.

## 6. Verify storage and follow-up before advertising

Use an organizer-controlled email and clearly labelled test details. After
deployment, request to join a real listed session and verify the row in Supabase
→ Table Editor → `registrations`, including the correct `group_id` and
`session_id`. Repeat that request to check duplicate handling, then request a
different session with the same email and check that it creates a separate row.
Submit two different book proposals from the same narrator email and verify both
rows. Repeat one title/author proposal to check that it does not create another
row. A book title is required; book author and phone are optional.
Check the Italian and English forms, error messages, mobile layout, keyboard
navigation and actual printed QR. Mark the test rows `withdrawn` afterward.

Before sharing the deployed website, confirm these operational details:

- The public organizer inbox is monitored and the privacy/contact page accurately
  names the organizer, purposes, processors, rights and retention/deletion process.
- Registration records and private exports are reviewed monthly and removed after
  six months or an applicable deletion request. This is a manual organizer task.
- Someone checks the database daily, replies within the published response time
  and keeps application/follow-up notes privately.
- Public group listings use the real agreed venue, narrator, book, language,
  future session times and capacity. Unconfirmed arrangements remain private drafts.
- The organizer reviews requests and proposals. For weekly groups each request
  counts toward the limit until withdrawn. Confirm attendance by email and
  close the listing when the series ends.
- Private exports exist and a failed/paused database is addressed before more
  invitations are shared. Mark labelled test records `withdrawn` after verification
  and exclude them from participant counts; delete them under the retention policy.

Add books and sessions through `data/groups.ts`, following
[ADD_BOOK_CLUBS.md](ADD_BOOK_CLUBS.md). Saved narrator proposals are private
applications, not live catalogue entries. Agree the details and add the listing
before readers can choose it.

## Troubleshooting

| Symptom | Check/action |
|---|---|
| Website loads but registration is unavailable | Run the read-only storage check; restore a paused project, apply current schema, verify production env and public contact email, then redeploy. |
| Missing new submissions | Inspect `registrations`; match `group_id`/`session_id` for joins. Earlier versions used separate legacy tables. Confirm the tested deployment and its database project. |
| Registration rejected as duplicate | A join repeats the same email/role/group/session, or a narrator repeats the same book title/author. Follow up on the existing row. Different books and different sessions are allowed. General new-group updates remain one request per email. |
| A club does not appear | Check that the entry is complete, confirmed, and has at least one valid future session. Check IDs and date/time offsets in `data/groups.ts`. |
| A listed club cannot accept joins | Check its `enrollment` status, the selected session time, and storage health. Full/closed or expired sessions cannot accept requests. |
| Anti-spam error after editing CAPTCHA env | Set both Turnstile keys or neither; verify hostname/widget configuration and redeploy. |
| No organizer alert | Verify both Resend env values and recipient/sender restrictions; check the database independently. |
| Works in dev but fails under `npm start` | Development JSON storage is intentionally unavailable in production; configure Supabase. |
| SQL/API permission error | Reapply the complete schema using SQL Editor and use a server secret/service-role key, not `anon`. |
