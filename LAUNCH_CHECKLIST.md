# Publication checklist — 4 November 2026

This revision presents Circolo del Libro as a book-club platform: browse books,
choose scheduled sessions and request to join, or propose a book as a narrator.
The organizer requested publication of this revision before adding the actual
books and session arrangements, so the new design can be reviewed online. The
catalogue remains empty until those details are supplied. Keep the steps below
for adding and announcing the first scheduled groups.

Organizer: Amirhossein Fattahi, amirhossein.fattahi98@gmail.com. The address remains
available through Contact and Privacy; it is not repeated in the global footer.

## Live verification — 4 November

The platform is published, and the session-storage migration is applied. The
public health check returns HTTP 200 with registration open. Both the reader
updates form and narrator proposal form saved live test submissions. The two
clearly labelled tests are marked withdrawn and must not count as applicants.

A private local backup was saved outside GitHub before the migration. Every
original record was compared unchanged afterward: 7 legacy reader records,
1 legacy narrator application and 3 existing registration records. There are
now 5 registration records including the two new withdrawn tests. Anonymous and
ordinary authenticated database clients cannot read the registration table.
The real book/session catalogue is still empty, so live session-join testing
will follow when a real group is supplied. Local session-join and duplicate
tests already pass. Organizer email-alert delivery is not independently verified.

## Before publishing this revision

1. **Collect the books from your narrators.** Confirm each book's title, author,
   narrator's public name, meeting language and a short description. Agree the
   reading assignment for each session.
2. **Agree the session arrangements.** Confirm the venue, full address, future
   date and time, duration, capacity and any cost or required purchase. Caffein
   and Steampower are venue candidates until an agreement is made.
3. **Add the real catalogue.** Follow [ADD_BOOK_CLUBS.md](ADD_BOOK_CLUBS.md) to edit
   `data/groups.ts`. Leave incomplete drafts unconfirmed. No fictional book clubs
   or demo sessions should appear publicly.
4. **Review the local preview.** Check English and Italian, the homepage, club
   cards and schedules, the selected-session join form, narrator proposals,
   Contact and Privacy. Test mobile and keyboard access. Check the displayed
   session time against the actual arrangement.
5. **Prepare storage before deployment.** Back up existing records privately,
   apply the 22 October session migration to the existing Supabase project, and
   run the read-only health check. See [DEPLOY.md](DEPLOY.md). The new release must
   not accept registrations against the older schema.
6. **Run the release checks.** Run lint, TypeScript, tests, production build and
   the production dependency audit. Review the current security advisories;
   the dependency assessment dated 12 October in README is historical.
7. **Publish after review.** A push to `main` triggers Vercel automatically.
   Verify the deployed revision, then submit clearly labelled reader and narrator
   tests with an organizer-controlled email. Confirm the saved group/session in
   Supabase, duplicate handling and a second session for the same reader. Check
   that one narrator can propose two different books while a repeated title/author
   is deduplicated. Mark test records `withdrawn`, then share the public link.

## What the organizer manages

- Open Supabase → Table Editor → `registrations` daily. New session requests have
  `group_id` and `session_id`; narrator proposals and new-group updates do not.
  Match those IDs to `data/groups.ts` and contact the reader personally.
- Check capacity before confirming attendance. The website saves requests; it
  does not automatically assign seats or send attendance confirmations.
- Review narrator proposals, agree the book and arrangements, then create the
  catalogue entry. A submitted proposal never creates a public group on its own.
- Set a group's `enrollment` to `full` or `closed` when it can no longer accept
  requests. Remove cancelled listings from the public catalogue promptly.
- Reply within the stated response time. Check the database even if organizer
  email alerts do not arrive; alert delivery has not been independently verified.
- Keep private backups outside GitHub. Review registration details and exports
  monthly and remove them under the site's retention policy, including requested
  deletions. There is no automatic deletion job.

## Local verification — 22 October

Lint, TypeScript, all 59 tests and the production build pass. The production
dependency audit reports zero known vulnerabilities. Tests cover fresh database
setup, upgrading the previous schema without losing rows, private access,
multiple session requests and multiple narrator book proposals.

Browser checks covered catalogue filtering, a full group without a join form,
selecting and saving a specific session, retaining fields after validation errors,
and an Italian narrator proposal with optional phone/author left blank. The
tested small-phone pages have no horizontal overflow at 320 × 568. Temporary
catalogue fixtures were removed afterward. These were local results at that
time; the hosted migration and live checks were completed on 4 November above.

## Previous release verification

The original Supabase project was resumed on 11 October. Verification on
12 October preserved 7 legacy reader records and 1 facilitator application,
confirmed private storage and tested both earlier interest forms. The two
labelled verification records were marked `withdrawn`. Those are historical
results, not proof that the new session fields are deployed or the database is
currently available.

The new migration preserves existing registrations and the older `group_signups`
and `facilitator_applications` tables. Do not replace the project or its working
keys just to apply this revision. No paid service is required by these changes;
review the providers' applicable limits before publication.
