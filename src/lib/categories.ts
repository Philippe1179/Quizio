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
  { id: 'countries', label: 'Countries', description: 'Capitals, flags, and world geography' },
  { id: 'history', label: 'History', description: 'Events, figures, and dates throughout time' },
  { id: 'science', label: 'Science', description: 'Biology, chemistry, physics, and more' },
  { id: 'sports', label: 'Sports', description: 'Teams, players, and sports trivia' },
  { id: 'pop-culture', label: 'Pop culture', description: 'Movies, music, TV, and entertainment' },
];

export const gameModes: GameMode[] = [
  { id: 'quiz', label: 'Multiple choice', description: 'Pick from four options.', path: '/quiz' },
  { id: 'type', label: 'Type it', description: 'No options, just your memory.', path: '/type' },
  { id: 'timed', label: 'Blitz', description: 'Ten seconds for each question.', path: '/timed' },
  { id: 'flashcard', label: 'Flashcards', description: 'Flip through at your own pace.', path: '/flashcard' },
  { id: 'survival', label: 'Survival', description: 'One wrong answer ends your run.', path: '/survival' },
];

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
