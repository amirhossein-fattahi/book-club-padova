// Add real books and agreed sessions here. See ADD_BOOK_CLUBS.md for a template.
export type Genre = 'classic' | 'literary' | 'mystery' | 'scifi' | 'nonfiction' | 'poetry';
export interface GroupSession {
  id: string;
  /** ISO 8601 including the local UTC offset, e.g. +01:00 in winter in Padova. */
  startsAt: string;
  durationMinutes: number;
}
export interface BookGroup {
  id: string;
  title: string;
  author: string;
  genre: Genre;
  /** The narrator's public display name. Internal name retained for compatibility. */
  facilitator: string;
  description: string;
  descriptionIt?: string;
  location: string;
  address: string;
  meetingLanguage: 'it' | 'en' | 'either';
  /** One signup and one stable session ID for the entire weekly series. */
  weekly?: boolean;
  totalSeats: number;
  /** Live weekly availability. Null indicates a temporary storage issue. */
  remaining?: number | null;
  confirmed: boolean;
  enrollment: 'open' | 'full' | 'closed';
  cover: [string, string];
  coverImage?: { src: string; width: number; height: number };
  sessions: GroupSession[];
}
// Drafts (confirmed: false) are hidden. No sample events are published as real ones.
export const groups: BookGroup[] = [
  {
    id: 'outlive',
    title: 'Outlive',
    author: 'Peter Attia',
    genre: 'nonfiction',
    facilitator: 'Amir Fattahi',
    description: 'What would you like to be able to do when you’re eighty? Join Amir for a conversation about the difference between living longer and living well. We’ll compare the ideas in Outlive with our own experiences, one Saturday at a time.',
    descriptionIt: 'Cosa ti piacerebbe riuscire a fare a ottant’anni? Insieme ad Amir parleremo della differenza tra vivere più a lungo e vivere bene. Sabato dopo sabato, confronteremo le idee di Outlive con le nostre esperienze.',
    location: 'Cafe Caffeine',
    address: 'Via Roma, 96, 35122 Padova PD',
    meetingLanguage: 'en',
    weekly: true,
    totalSeats: 7,
    confirmed: true,
    enrollment: 'open',
    cover: ['#356357', '#172f32'],
    coverImage: { src: '/outlive.jpg', width: 1972, height: 2560 },
    sessions: [
      { id: 'saturdays-2027', startsAt: '2027-01-16T15:30:00+01:00', durationMinutes: 45 }
    ]
  }
];
