# Add a book club and its sessions

Edit **`data/groups.ts`**. This is the source for the book-club catalogue; narrator
proposals saved in Supabase do not appear on the website automatically.
Each narrator can propose several books. Repeating the same title and author from
the same email does not create another proposal; case and outer spaces are ignored.

The current weekly group is Outlive. A push to `main` deploys the catalogue.
For any new database, install the weekly registration function in
`supabase/migrations/20261228_weekly_signup.sql` after the session migration.
It is already installed on the current site and included in the fresh schema.

## 1. Collect the details

For each club, agree the book title and author, narrator's public name, a short
description in both languages, meeting language, venue and full address,
capacity, date, time and duration. Keep prices and assignments off the website.
The narrator shares reading plans in person. Confirm the arrangements with
the narrator and venue before publishing them.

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
    descriptionIt: 'Descrizione in italiano.',
    weekly: true,
    totalSeats: 10,
    confirmed: false,
    enrollment: 'open',
    cover: ['#8f5735', '#294d3c'],
    sessions: [
      {
        id: 'session-1',
        startsAt: 'YYYY-MM-DDT19:00:00+01:00',
        durationMinutes: 90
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
- A weekly group has exactly one session with a stable ID. Enter the first
  Saturday (or other agreed day) once. The date advances weekly at the same
  Padova time, including across daylight saving. Close the listing manually
  when the series ends. A new series needs a new group ID.
- For weekly groups, `totalSeats` limits signup requests for the whole series.
  Use an integer from 1 to 100. New, contacted and active requests count.
  Mark a cancellation `withdrawn` to release its place. The organizer confirms
  attendance by email. For separate session requests, omit `weekly` and manage
  capacity manually.
- Save the cover in `public/` and provide its original pixel dimensions in
  `coverImage`. For example, Outlive uses `{ src: '/outlive.jpg', width: 1972, height: 2560 }`
  from [Goodreads](https://www.goodreads.com/book/show/63211112-outlive).
  The two colors in `cover` provide a fallback for books without artwork.

For groups without weekly signup, add further dates to `sessions`. Use stable, unique group IDs and session IDs. Saved join requests refer
to them, so do not reuse an old ID for a different book or meeting.

## 3. Preview the catalogue

Run `npm run dev`, open the local website and check both languages. Incomplete,
unconfirmed or past-only groups are not shown. Once all real details are entered
and agreed, change `confirmed` to `true` and check the club card, full schedule
and join form. Verify the date, time, address, narrator, language and
capacity against your agreement.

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

Test a labelled join request and repeat it. For weekly groups check that
the series has only one signup. For separate sessions test a second date.
Verify the group and session IDs privately and mark all tests withdrawn.
