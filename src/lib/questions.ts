import countriesData from '@/data/questions/countries.json';
import historyData from '@/data/questions/history.json';
import scienceData from '@/data/questions/science.json';
import sportsData from '@/data/questions/sports.json';
import popCultureData from '@/data/questions/pop-culture.json';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Question = {
  id: string;
  question: string;
  answer: string;
  options: string[];
  difficulty?: Difficulty;
  acceptedAnswers?: string[];
  explanation?: string;
  geoName?: string;
};

const questionMap: Record<string, Question[]> = {
  countries: countriesData as Question[],
  history: historyData as Question[],
  science: scienceData as Question[],
  sports: sportsData as Question[],
  'pop-culture': popCultureData as Question[],
};

export function getQuestions(category: string, difficulty?: Difficulty): Question[] {
  const all = questionMap[category] ?? [];
  if (!difficulty) return all;
  return all.filter((q) => q.difficulty === difficulty);
}

export function getAllQuestions(): Question[] {
  return Object.values(questionMap).flat();
}

export function shuffleArray<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

// Ignores case, accents, punctuation, hyphens between words and a leading article.
function normalizeAnswer(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ø/g, 'o')
    .replace(/&/g, ' and ')
    .replace(/['’‘.,!?"“”()]/g, '')
    .replace(/(?<=[a-z])[-–—](?=[a-z])/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '');
}

function withoutBrackets(text: string): string {
  return text.replace(/\([^)]*\)/g, '').trim();
}

export function isCorrectAnswer(userAnswer: string, question: Question): boolean {
  const typed = normalizeAnswer(userAnswer);
  const accepted = [question.answer, withoutBrackets(question.answer), ...(question.acceptedAnswers ?? [])];
  return typed !== '' && accepted.some((a) => normalizeAnswer(a) === typed);
}

/** Long or multi-part answers aren't fair to type word for word. */
export function isTypeable(question: Question): boolean {
  const answer = withoutBrackets(question.answer);
  return answer.length <= 30 && answer.split(/\s+/).length <= 4 && !answer.includes('/');
}
