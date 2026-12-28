# Publication checklist — 28 December 2026

Outlive by Peter Attia starts on 16 January 2027. Amir Fattahi leads the
English group at Cafe Caffeine, Via Roma, 96, 35122 Padova PD, Saturdays from
15:30 to 16:15. One signup covers the series. Seven requests fill the group.
Withdrawals release places. Close the group in the catalogue when it ends.

The two labelled live tests (reader updates and proposal) showed success,
persisted once each in Supabase, and generated separate Resend alerts in Gmail.
Both are withdrawn. The organizer handles replies and attendance confirmations.
The Live registration health workflow checks the site three times daily.

Organizer: Amirhossein Fattahi, amirhossein.fattahi98@gmail.com. The address remains
available through Contact and Privacy; it is not repeated in the global footer.

## Historical verification — 4 November

The platform is published, and the session-storage migration is applied. The
public health check returns HTTP 200 with registration open. Both the reader
updates form and narrator proposal form saved live test submissions. The two
clearly labelled tests are marked withdrawn and must not count as applicants.

A private local backup was saved outside GitHub before the migration. Every
original record was compared unchanged afterward: 7 legacy reader records,
1 legacy narrator application and 3 existing registration records. There are
now 5 registration records including the two new withdrawn tests. Anonymous and
ordinary authenticated database clients cannot read the registration table.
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
  email alerts do not arrive.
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
