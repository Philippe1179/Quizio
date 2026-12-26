import { type Question } from '@/lib/questions';
import { finaleForDay, FINALE_MAX, type FinalePrompt } from '@/lib/finale';
import { DAILY_LEVELS } from '@/data/dailyLevels';
import { dailyQuestions, DAILY_EPOCH } from '@/data/dailyQuestions';

const DAY_MS = 86400000;
const QUESTIONS_PER_DAY = 10;
// The old ten-question days only ever drew on the first 300 questions.
const TEN_QUESTION_SLOTS = 30;

// From this date on, a quiz is four questions, easy to hard, and a finale.
const FINALE_START = '2026-12-25';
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

function tenQuestions(dateStr: string): Question[] {
  const slot = mod(daysBetween(DAILY_EPOCH, dateStr), TEN_QUESTION_SLOTS);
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
