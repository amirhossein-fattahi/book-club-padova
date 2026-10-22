// Add real books and agreed sessions here. See ADD_BOOK_CLUBS.md for a template.
export type Genre = 'classic' | 'literary' | 'mystery' | 'scifi' | 'nonfiction' | 'poetry';
export interface GroupSession {
  id: string;
  /** ISO 8601 including the local UTC offset, e.g. +01:00 in winter in Padova. */
  startsAt: string;
  durationMinutes: number;
  readingAssignment: string;
}
export interface BookGroup {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  /** The narrator's public display name. Internal name retained for compatibility. */
  facilitator: string;
  description: string;
  location: string;
  address: string;
  meetingLanguage: 'it' | 'en' | 'either';
  cost: string;
  totalSeats: number;
  confirmed: boolean;
  enrollment: 'open' | 'full' | 'closed';
  cover: [string, string];
  sessions: GroupSession[];
}
// Drafts (confirmed: false) are hidden. No sample events are published as real ones.
export const groups: BookGroup[] = [];
