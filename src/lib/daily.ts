import { type Question } from '@/lib/questions';
import { finaleForDay, FINALE_MAX, type FinalePrompt } from '@/lib/finale';
import { DAILY_LEVELS } from '@/data/dailyLevels';
import { dailyQuestions, DAILY_EPOCH } from '@/data/dailyQuestions';

const DAY_MS = 86400000;
const QUESTIONS_PER_DAY = 10;

// From this date on, each day mixes topics. Earlier days keep the original
// in-order slices so archived quizzes still match their leaderboards.
const MIXED_START = '2026-12-27';
const DAYS_PER_BLOCK = 15;
const BLOCK_SIZE = DAYS_PER_BLOCK * QUESTIONS_PER_DAY;
// The first mixed block starts at the questions that were used longest ago.
const MIXED_OFFSET = 220;

// From this date on, a quiz is four questions, easy to hard, and a finale.
const FINALE_START = '2026-12-28';
const FINALE_WORTH = [5, 10, 15, 20];

export type DailyQuiz = {
  questions: Question[];
  /** Points for each question. */
  worth: number[];
  finale: FinalePrompt | null;
};

const questionsById = new Map(dailyQuestions.map((q) => [q.id, q]));

export function getTodayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.floor((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / DAY_MS);
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

// Every player must get the same quiz, so the shuffle is seeded (mulberry32).
function seededShuffle<T>(items: T[], seed: number): T[] {
  let state = seed;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// The question list is grouped by topic. Cutting a block into 10 consecutive
// strips and taking one question from each gives every day a spread of topics.
// Alternating blocks keeps at least 15 days between repeats of a question.
function getMixedQuestions(mixedDay: number): Question[] {
  const block = Math.floor(mixedDay / DAYS_PER_BLOCK);
  const day = mixedDay % DAYS_PER_BLOCK;
  const blockCount = Math.floor(dailyQuestions.length / BLOCK_SIZE);
  const start = MIXED_OFFSET + (block % blockCount) * BLOCK_SIZE;

  const picks = Array.from({ length: QUESTIONS_PER_DAY }, (_, strip) => {
    const indexes = Array.from(
      { length: DAYS_PER_BLOCK },
      (_, i) => (start + strip * DAYS_PER_BLOCK + i) % dailyQuestions.length,
    );
    return dailyQuestions[seededShuffle(indexes, block * 1000 + strip)[day]];
  });
  return seededShuffle(picks, 1_000_000 + mixedDay);
}

function tenQuestions(dateStr: string): Question[] {
  const mixedDay = daysBetween(MIXED_START, dateStr);
  if (mixedDay >= 0) return getMixedQuestions(mixedDay);

  const totalSlots = Math.floor(dailyQuestions.length / QUESTIONS_PER_DAY);
  const slot = mod(daysBetween(DAILY_EPOCH, dateStr), totalSlots);
  return dailyQuestions.slice(slot * QUESTIONS_PER_DAY, (slot + 1) * QUESTIONS_PER_DAY);
}

export function getDailyQuiz(dateStr: string): DailyQuiz {
  const day = daysBetween(FINALE_START, dateStr);
  if (day < 0) {
    const questions = tenQuestions(dateStr);
    return { questions, worth: questions.map(() => 100 / questions.length), finale: null };
  }
  return {
    questions: DAILY_LEVELS.map((level) => questionsById.get(level[day % level.length])!),
    worth: FINALE_WORTH,
    finale: finaleForDay(day),
  };
}

/** A quiz's score out of 100. */
export function quizPoints(quiz: DailyQuiz, marks: (boolean | undefined)[], finalePoints: number | null): number {
  return quiz.worth.reduce((sum, points, i) => sum + (marks[i] ? points : 0), finalePoints ?? 0);
}

/** How the ring shows a quiz: each part is as wide as the points it's worth. */
export function quizSlices(
  quiz: DailyQuiz,
  marks: (boolean | undefined)[],
  finalePoints: number | null,
): { weight: number; won: number | null }[] {
  const slices = quiz.worth.map((weight, i) => ({
    weight,
    won: marks[i] === undefined ? null : marks[i] ? 1 : 0,
  }));
  if (!quiz.finale) return slices;
  return [...slices, { weight: FINALE_MAX, won: finalePoints === null ? null : finalePoints / FINALE_MAX }];
}

export function isValidPastDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const time = Date.parse(dateStr + 'T00:00:00Z');
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== dateStr) return false;
  return dateStr >= DAILY_EPOCH && dateStr < getTodayUTC();
}

/** True when an archived quiz has the same questions as today's challenge. */
export function matchesTodaysQuiz(dateStr: string): boolean {
  const todayIds = new Set(getDailyQuiz(getTodayUTC()).questions.map((q) => q.id));
  return getDailyQuiz(dateStr).questions.every((q) => todayIds.has(q.id));
}
