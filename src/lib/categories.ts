export type Category = {
  id: string;
  label: string;
  description: string;
};

export type GameMode = {
  id: string;
  label: string;
  description: string;
  path: string;
};

export const categories: Category[] = [
  { id: 'countries', label: 'Countries & Geography', description: 'Capitals, flags, and world geography' },
  { id: 'history', label: 'History', description: 'Events, figures, and dates throughout time' },
  { id: 'science', label: 'Science', description: 'Biology, chemistry, physics, and more' },
  { id: 'sports', label: 'Sports', description: 'Teams, players, and sports trivia' },
  { id: 'pop-culture', label: 'Pop Culture', description: 'Movies, music, TV, and entertainment' },
];

export const gameModes: GameMode[] = [
  { id: 'quiz',  label: 'Multiple Choice', description: 'Answer questions with 4 options',          path: '/quiz'  },
  { id: 'timed', label: 'Blitz',           description: '10 seconds per question — no mercy',       path: '/timed' },
  { id: 'type',  label: 'Type the Answer', description: 'No options — type it from memory',         path: '/type' },
  { id: 'flashcard', label: 'Flashcards',  description: 'Flip through cards at your own pace',      path: '/flashcard' },
];

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
