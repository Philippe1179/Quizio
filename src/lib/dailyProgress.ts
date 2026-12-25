import type { Question } from '@/lib/questions';

// Keeps an in-progress daily challenge in this browser, so refreshing resumes
// the same attempt and timer instead of starting over.

const PREFIX = 'quizio-daily-';

export interface DailyProgress {
  questionIds: string[];
  startedAt: number;
  finishedAt: number | null;
  selections: string[];
  /** Set once the finale's clock starts. The answer stays null if time runs out. */
  finale?: { startedAt: number; answer: string | null; points: number | null };
}

function storageKey(dateStr: string, uid: string | undefined): string {
  return `${PREFIX}${dateStr}-${uid ?? 'guest'}`;
}

function read(key: string, questions: Question[]): DailyProgress | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as DailyProgress | null;
    if (!saved || typeof saved.startedAt !== 'number' || !Array.isArray(saved.selections)) return null;
    if (saved.questionIds?.join() !== questions.map((q) => q.id).join()) return null;
    if (saved.selections.length > questions.length) return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveDailyProgress(dateStr: string, uid: string | undefined, progress: DailyProgress): void {
  try {
    localStorage.setItem(storageKey(dateStr, uid), JSON.stringify(progress));
  } catch {}
}

/** Reads today's attempt without starting one. */
export function peekDailyProgress(
  dateStr: string,
  uid: string | undefined,
  questions: Question[],
): DailyProgress | null {
  return read(storageKey(dateStr, uid), questions)
    ?? (uid ? read(storageKey(dateStr, undefined), questions) : null);
}

/** Resumes today's attempt, or starts one. A guest's attempt carries over when they sign in. */
export function loadOrStartDailyProgress(
  dateStr: string,
  uid: string | undefined,
  questions: Question[],
): DailyProgress {
  const guestKey = storageKey(dateStr, undefined);
  const own = read(storageKey(dateStr, uid), questions);
  const guest = uid && !own ? read(guestKey, questions) : null;
  const progress = own ?? guest ?? {
    questionIds: questions.map((q) => q.id),
    startedAt: Date.now(),
    finishedAt: null,
    selections: [],
  };

  saveDailyProgress(dateStr, uid, progress);
  try {
    if (guest) localStorage.removeItem(guestKey);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && !key.startsWith(PREFIX + dateStr)) localStorage.removeItem(key);
    }
  } catch {}
  return progress;
}
