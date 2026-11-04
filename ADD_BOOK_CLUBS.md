# Add a book club and its sessions

Edit **`data/groups.ts`**. This is the source for the book-club catalogue; narrator
proposals saved in Supabase do not appear on the website automatically.
Each narrator can propose several books. Repeating the same title and author from
the same email does not create another proposal; case and outer spaces are ignored.

The platform can be published before the first books are added. An empty catalogue
shows the next-selection message and new-group updates form. Add real books when
ready; a push to `main` triggers Vercel to deploy the updated catalogue.
The existing production database was upgraded on 4 November 2026; adding books
does not require another Supabase project or repeating that completed migration.

## 1. Collect the details

For each club, agree the book title and author, narrator's public name, a short
description, meeting language, venue and full address, cost or drink requirement,
capacity, and at least one future session. Each session needs a date, start time,
duration and reading assignment. Confirm the arrangements with the narrator and
venue before publishing them.

## 2. Add an entry

Add an object inside the `groups` array. This is a **template only**, not an event
to publish. Replace every capitalized placeholder and supply real future dates.
Keep `confirmed: false` until everything is agreed.

```ts
export const groups: BookGroup[] = [
  {
    id: 'unique-book-club-slug',
    title: 'BOOK TITLE',
    author: 'BOOK AUTHOR',
    genre: 'literary',
    facilitator: 'NARRATOR PUBLIC NAME',
    description: 'A short introduction to the book and the discussion.',
    location: 'AGREED VENUE NAME',
    address: 'FULL VENUE ADDRESS, Padova',
    meetingLanguage: 'it',
    cost: 'AGREED COST OR DRINK REQUIREMENT',
    totalSeats: 10,
    confirmed: false,
    enrollment: 'open',
    cover: ['#8f5735', '#294d3c'],
    sessions: [
      {
        id: 'session-1',
        startsAt: 'YYYY-MM-DDT19:00:00+01:00',
        durationMinutes: 90,
        readingAssignment: 'READING TO COMPLETE BEFORE THIS SESSION'
      }
    ]
  }
];
```

- `facilitator` is the internal field name; visitors see **narrator**.
- Keep the book title within 200 characters and author within 160, matching the
  registration database. Both are required for a published listing.
- Group and session IDs use lowercase letters, numbers and single hyphens, with
  no spaces and at most 80 characters. Group IDs must be unique across the
  catalogue; session IDs must be unique within their group.
- `genre`: `classic`, `literary`, `mystery`, `scifi`, `nonfiction` or `poetry`.
- `meetingLanguage`: `it`, `en` or `either` for a bilingual discussion.
- `startsAt` must be a real ISO date and time with its timezone offset. Replace
  `YYYY-MM-DD` and use the offset that applies in Padova on that date. Do not
  write only a weekday or an ambiguous date such as `07/11`. The website displays
  session times in Padova's `Europe/Rome` timezone.
- `durationMinutes` must be an integer from 15 to 240.
- `readingAssignment` can specify chapters/pages or say that no advance reading
  is needed. Do not leave visitors guessing what to prepare.
- `totalSeats` is the agreed capacity, not a live count of remaining seats. The
  organizer confirms attendance and tracks capacity privately. Use a whole number
  from 1 to 100.
- `cover` supplies two colors for the illustrated book cover; no image upload is
  required.

Add more objects for other books and more entries in `sessions` for later
meetings. Use stable, unique group IDs and session IDs. Saved join requests refer
to them, so do not reuse an old ID for a different book or meeting.

## 3. Preview the catalogue

Run `npm run dev`, open the local website and check both languages. Incomplete,
unconfirmed or past-only groups are not shown. Once all real details are entered
and agreed, change `confirmed` to `true` and check the club card, full schedule
and join form. Verify the date, time, address, narrator, reading assignment and
cost against your agreement.

Use `enrollment: 'full'` when capacity is reached or `'closed'` when registration
is closed. The listing can remain visible, but it cannot accept join requests.
Use `confirmed: false` to remove a cancelled or unapproved listing from the public
catalogue. Keep old request records private rather than editing their IDs.

## 4. Publish when the content is ready

Follow [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) and [DEPLOY.md](DEPLOY.md). The new
session registration fields require
`supabase/migrations/20261022_group_sessions.sql` before deployment. Preserve the
existing project and its records; no replacement account
or paid service is needed for this update.

Test a clearly labelled join request, a repeated request, a second session for the
same reader, and a narrator proposal before sharing the site. Check the saved
`group_id` and `session_id` in Supabase → Table Editor → `registrations`. A form
success message means the request was saved; it does not send an automatic
attendance confirmation. Mark test records `withdrawn` afterward.
