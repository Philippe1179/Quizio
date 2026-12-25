import { db } from './firebase';
import { getTodayUTC } from './daily';
import {
  collection, doc, getDoc, setDoc, addDoc, getDocs, updateDoc, deleteField,
  query, orderBy, limit, serverTimestamp, runTransaction, writeBatch,
} from 'firebase/firestore';

// User docs are readable by every signed-in player, so never store emails or
// real names in them. Older docs had both; this removes them on sign-in.
export async function ensureUserDoc(uid: string): Promise<void> {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { createdAt: serverTimestamp() }, { merge: true });
    return;
  }
  const data = snap.data();
  if ('email' in data || 'displayName' in data) {
    await updateDoc(ref, { email: deleteField(), displayName: deleteField() });
  }
}

export interface ScorePayload {
  game: string;
  category: string | null;
  label: string;
  score: number;
  total: number;
  pct: number;
}

export async function getUsername(uid: string): Promise<string | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return (snap.data()?.username as string | undefined) ?? null;
}

export async function claimUsername(uid: string, username: string): Promise<void> {
  const key = username.toLowerCase();
  const usernameRef = doc(db, 'usernames', key);
  const userRef = doc(db, 'users', uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(usernameRef);
    if (snap.exists()) throw new Error('taken');
    tx.set(usernameRef, { uid });
    tx.set(userRef, { username }, { merge: true });
  });
}

export async function saveScore(
  uid: string,
  payload: ScorePayload,
  _username?: string | null,
): Promise<void> {
  await addDoc(collection(db, 'users', uid, 'scores'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export interface ScoreRecord extends ScorePayload {
  id: string;
  createdAt: Date;
}

export async function getUserScores(uid: string): Promise<ScoreRecord[]> {
  const q = query(
    collection(db, 'users', uid, 'scores'),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as ScorePayload),
    createdAt: d.data().createdAt?.toDate() ?? new Date(),
  }));
}

/** Survival, typing and flashcards don't have a meaningful percentage score. */
export function hasPercentScore(game: string): boolean {
  return game !== 'survival' && game !== 'typing' && game !== 'flashcard';
}

/** Best percentage per category or game. 'typing-wpm' is the best WPM instead. */
export async function getUserBests(uid: string): Promise<Record<string, number>> {
  const snap = await getDocs(collection(db, 'users', uid, 'scores'));
  const bests: Record<string, number> = {};
  snap.docs.forEach((d) => {
    const data = d.data() as ScorePayload;
    if (data.game === 'typing') {
      bests['typing-wpm'] = Math.max(bests['typing-wpm'] ?? 0, data.score);
      return;
    }
    if (!hasPercentScore(data.game)) return;
    const key = data.category ?? data.game;
    bests[key] = Math.max(bests[key] ?? 0, data.pct);
  });
  return bests;
}

// ── Daily challenge ────────────────────────────────────────────────────────────

export interface DailyLeaderboardEntry {
  userId: string;
  username: string | null;
  score: number;
  total: number;
  pct: number;
  timeTaken: number | null;
  completedAt: Date;
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  lastDailyDate: string | null;
}

export async function getDailyScore(
  uid: string,
  dateStr: string,
): Promise<DailyLeaderboardEntry | null> {
  const ref = doc(db, 'dailyScores', dateStr, 'entries', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    userId: d.userId as string,
    username: d.username as string | null,
    score: d.score as number,
    total: d.total as number,
    pct: d.pct as number,
    timeTaken: (d.timeTaken as number | undefined) ?? null,
    completedAt: d.completedAt?.toDate() ?? new Date(),
  };
}

export async function getUserDailyScoresForDates(
  uid: string,
  dates: string[],
): Promise<Record<string, DailyLeaderboardEntry>> {
  const results = await Promise.all(
    dates.map((date) => getDailyScore(uid, date).then((entry) => [date, entry] as const))
  );
  return Object.fromEntries(
    results.filter((pair): pair is [string, DailyLeaderboardEntry] => pair[1] !== null)
  );
}

export async function getUserDailyScoresWithRank(
  uid: string,
  dates: string[],
): Promise<Record<string, { entry: DailyLeaderboardEntry; rank: number }>> {
  const userScores = await getUserDailyScoresForDates(uid, dates);
  const playedDates = Object.keys(userScores);
  if (playedDates.length === 0) return {};

  const boards = await Promise.all(
    playedDates.map((date) => getDailyLeaderboard(date).then((entries) => [date, entries] as const))
  );

  const result: Record<string, { entry: DailyLeaderboardEntry; rank: number }> = {};
  for (const [date, entries] of boards) {
    const rank = entries.findIndex((e) => e.userId === uid) + 1;
    if (rank > 0) result[date] = { entry: userScores[date], rank };
  }
  return result;
}

/** Saves today's score, total and streak together, so they can't get out of step. */
export async function saveDailyResult(
  uid: string,
  dateStr: string,
  payload: { score: number; total: number; pct: number; timeTaken: number },
  username: string | null,
): Promise<StreakInfo> {
  const userRef = doc(db, 'users', uid);
  const entryRef = doc(db, 'dailyScores', dateStr, 'entries', uid);
  const historyRef = doc(collection(db, 'users', uid, 'scores'));

  return runTransaction(db, async (tx) => {
    const [userSnap, entrySnap] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    const data = userSnap.data() ?? {};
    const lastDate = data.lastDailyDate as string | undefined;
    const previousStreak = (data.currentStreak as number) || 0;
    const previousLongest = (data.longestStreak as number) || 0;

    // Already saved, for example from another tab. The first score stands.
    if (entrySnap.exists()) {
      return { currentStreak: previousStreak, longestStreak: previousLongest, lastDailyDate: lastDate ?? null };
    }

    const currentStreak =
      lastDate === dateStr ? previousStreak :
      lastDate === yesterdayUTC(dateStr) ? previousStreak + 1 :
      1;
    const longestStreak = Math.max(previousLongest, currentStreak);

    tx.set(entryRef, { userId: uid, username, ...payload, completedAt: serverTimestamp() });
    tx.set(historyRef, {
      game: 'daily',
      category: null,
      label: `Daily Challenge — ${dateStr}`,
      ...payload,
      createdAt: serverTimestamp(),
    });
    tx.set(userRef, {
      totalCorrect: ((data.totalCorrect as number) || 0) + payload.score,
      currentStreak,
      longestStreak,
      lastDailyDate: dateStr,
    }, { merge: true });

    return { currentStreak, longestStreak, lastDailyDate: dateStr };
  });
}

export async function getDailyLeaderboard(
  dateStr: string,
): Promise<DailyLeaderboardEntry[]> {
  const snap = await getDocs(collection(db, 'dailyScores', dateStr, 'entries'));
  return snap.docs
    .map((d) => ({
      userId: d.data().userId as string,
      username: d.data().username as string | null,
      score: d.data().score as number,
      total: d.data().total as number,
      pct: d.data().pct as number,
      timeTaken: (d.data().timeTaken as number | undefined) ?? null,
      completedAt: d.data().completedAt?.toDate() ?? new Date(),
    }))
    .sort((a, b) => b.pct - a.pct || (a.timeTaken ?? Infinity) - (b.timeTaken ?? Infinity));
}

// ── Hall of Fame ───────────────────────────────────────────────────────────────

export interface HallOfFameEntry {
  userId: string;
  username: string | null;
  longestStreak: number;
  currentStreak: number;
}

export async function getHallOfFame(limitCount = 10): Promise<HallOfFameEntry[]> {
  const q = query(
    collection(db, 'users'),
    orderBy('longestStreak', 'desc'),
    limit(limitCount),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      userId: d.id,
      username: (d.data().username as string | undefined) ?? null,
      longestStreak: (d.data().longestStreak as number) || 0,
      currentStreak: activeStreak(
        (d.data().currentStreak as number) || 0,
        (d.data().lastDailyDate as string | undefined) ?? null,
      ),
    }))
    .filter((e) => e.longestStreak > 0);
}

// ── Streaks ────────────────────────────────────────────────────────────────────

function yesterdayUTC(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// The stored streak only changes when someone plays, so treat it as over once a
// full day has been missed.
function activeStreak(streak: number, lastDate: string | null): number {
  const today = getTodayUTC();
  return lastDate !== null && lastDate >= yesterdayUTC(today) ? streak : 0;
}

export async function getStreak(uid: string): Promise<StreakInfo> {
  const snap = await getDoc(doc(db, 'users', uid));
  const data = snap.data() ?? {};
  const lastDailyDate = (data.lastDailyDate as string | undefined) ?? null;
  return {
    currentStreak: activeStreak((data.currentStreak as number) || 0, lastDailyDate),
    longestStreak: (data.longestStreak as number) || 0,
    lastDailyDate,
  };
}

// ── Public profiles ───────────────────────────────────────────────────────────

export type ProfileVisibility = 'public' | 'friends' | 'private';

export interface PublicProfile {
  uid: string;
  username: string;
  currentStreak: number;
  longestStreak: number;
  totalCorrect: number;
  visibility: ProfileVisibility;
}

export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  const usernameSnap = await getDoc(doc(db, 'usernames', username.toLowerCase()));
  if (!usernameSnap.exists()) return null;
  const uid = usernameSnap.data().uid as string;
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (!userSnap.exists()) return null;
  const d = userSnap.data();
  return {
    uid,
    username: (d.username as string | undefined) ?? username,
    currentStreak: activeStreak((d.currentStreak as number) || 0, (d.lastDailyDate as string | undefined) ?? null),
    longestStreak: (d.longestStreak as number) || 0,
    totalCorrect: (d.totalCorrect as number) || 0,
    visibility: (d.profileVisibility as ProfileVisibility | undefined) ?? 'public',
  };
}

export async function setProfileVisibility(uid: string, visibility: ProfileVisibility): Promise<void> {
  await setDoc(doc(db, 'users', uid), { profileVisibility: visibility }, { merge: true });
}

export type FriendshipStatus = 'self' | 'friends' | 'outgoing' | 'incoming' | 'none';

export async function getFriendshipStatus(myUid: string, theirUid: string): Promise<FriendshipStatus> {
  if (myUid === theirUid) return 'self';
  const [friendSnap, outgoingSnap, incomingSnap] = await Promise.all([
    getDoc(doc(db, 'users', myUid, 'friends', theirUid)),
    getDoc(doc(db, 'users', myUid, 'outgoingRequests', theirUid)),
    getDoc(doc(db, 'users', myUid, 'incomingRequests', theirUid)),
  ]);
  if (friendSnap.exists()) return 'friends';
  if (outgoingSnap.exists()) return 'outgoing';
  if (incomingSnap.exists()) return 'incoming';
  return 'none';
}

// ── Survival mode ─────────────────────────────────────────────────────────────

export interface SurvivalEntry {
  userId: string;
  username: string | null;
  score: number;
}

export async function saveSurvivalScore(
  uid: string,
  category: string,
  score: number,
  username: string | null,
): Promise<void> {
  const ref = doc(db, 'survivalScores', category, 'entries', uid);
  const existing = await getDoc(ref);
  const best = (existing.data()?.score as number) || 0;
  if (score > best) {
    await setDoc(ref, { userId: uid, username: username ?? null, score, updatedAt: serverTimestamp() });
  }
  await addDoc(collection(db, 'users', uid, 'scores'), {
    game: 'survival',
    category,
    label: `Survival — ${category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ')}`,
    score,
    total: score,
    pct: 100,
    createdAt: serverTimestamp(),
  });
}

export async function getSurvivalLeaderboard(category: string, limitCount = 10): Promise<SurvivalEntry[]> {
  const snap = await getDocs(collection(db, 'survivalScores', category, 'entries'));
  return snap.docs
    .map((d) => ({
      userId: d.id,
      username: (d.data().username as string | undefined) ?? null,
      score: (d.data().score as number) || 0,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limitCount);
}

export async function getAllSurvivalLeaderboards(
  categoryIds: string[],
  limitCount = 5,
): Promise<Record<string, SurvivalEntry[]>> {
  const results = await Promise.all(
    categoryIds.map((id) => getSurvivalLeaderboard(id, limitCount).then((entries) => [id, entries] as const))
  );
  return Object.fromEntries(results);
}

// ── Typing speed ──────────────────────────────────────────────────────────────

export interface TypingEntry {
  userId: string;
  username: string | null;
  wpm: number;
  accuracy: number;
  attribution?: string | null;
  wordCount?: number | null;
}

export async function saveTypingScore(
  uid: string,
  wpm: number,
  accuracy: number,
  username: string | null,
  attribution?: string | null,
  wordCount?: number | null,
): Promise<void> {
  const ref = doc(db, 'typingScores', 'global', 'entries', uid);
  const existing = await getDoc(ref);
  const best = (existing.data()?.wpm as number) || 0;
  if (wpm > best) {
    await setDoc(ref, {
      userId: uid,
      username: username ?? null,
      wpm,
      accuracy,
      attribution: attribution ?? null,
      wordCount: wordCount ?? null,
      updatedAt: serverTimestamp(),
    });
  }
  await addDoc(collection(db, 'users', uid, 'scores'), {
    game: 'typing',
    category: null,
    label: `Typing Speed — ${wpm} WPM`,
    score: wpm,
    total: 150,
    pct: Math.min(100, Math.round((wpm / 150) * 100)),
    createdAt: serverTimestamp(),
  });
}

export async function getTypingLeaderboard(limitCount = 10): Promise<TypingEntry[]> {
  const snap = await getDocs(collection(db, 'typingScores', 'global', 'entries'));
  return snap.docs
    .map((d) => ({
      userId: d.id,
      username: (d.data().username as string | undefined) ?? null,
      wpm: (d.data().wpm as number) || 0,
      accuracy: (d.data().accuracy as number) || 0,
      attribution: (d.data().attribution as string | undefined) ?? null,
      wordCount: (d.data().wordCount as number | undefined) ?? null,
    }))
    .sort((a, b) => b.wpm - a.wpm)
    .slice(0, limitCount);
}

// ── All-time leaderboard ───────────────────────────────────────────────────────

export interface AllTimeEntry {
  userId: string;
  username: string | null;
  totalCorrect: number;
}

export async function getAllTimeLeaderboard(limitCount = 20): Promise<AllTimeEntry[]> {
  const q = query(
    collection(db, 'users'),
    orderBy('totalCorrect', 'desc'),
    limit(limitCount),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      userId: d.id,
      username: (d.data().username as string | undefined) ?? null,
      totalCorrect: (d.data().totalCorrect as number) || 0,
    }))
    .filter((e) => e.totalCorrect > 0);
}

// ── Friends ────────────────────────────────────────────────────────────────────

export interface FriendEntry {
  uid: string;
  username: string | null;
}

export async function getFriends(uid: string): Promise<FriendEntry[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'friends'));
  return snap.docs.map((d) => ({
    uid: d.id,
    username: (d.data().username as string | undefined) ?? null,
  }));
}

export interface IncomingRequest {
  fromUid: string;
  fromUsername: string | null;
  createdAt: Date;
}

export interface OutgoingRequest {
  toUid: string;
  toUsername: string | null;
  createdAt: Date;
}

export async function getIncomingRequests(uid: string): Promise<IncomingRequest[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'incomingRequests'));
  return snap.docs.map((d) => ({
    fromUid: d.id,
    fromUsername: (d.data().fromUsername as string | undefined) ?? null,
    createdAt: d.data().createdAt?.toDate() ?? new Date(),
  }));
}

export async function getOutgoingRequests(uid: string): Promise<OutgoingRequest[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'outgoingRequests'));
  return snap.docs.map((d) => ({
    toUid: d.id,
    toUsername: (d.data().toUsername as string | undefined) ?? null,
    createdAt: d.data().createdAt?.toDate() ?? new Date(),
  }));
}

export async function sendFriendRequest(myUid: string, targetUsername: string): Promise<void> {
  const key = targetUsername.toLowerCase();
  const usernameSnap = await getDoc(doc(db, 'usernames', key));
  if (!usernameSnap.exists()) throw new Error('not_found');
  const targetUid = usernameSnap.data().uid as string;
  if (targetUid === myUid) throw new Error('self');

  const [alreadyFriend, alreadyOutgoing, theyRequestedMe, mySnap, targetSnap] = await Promise.all([
    getDoc(doc(db, 'users', myUid, 'friends', targetUid)),
    getDoc(doc(db, 'users', myUid, 'outgoingRequests', targetUid)),
    getDoc(doc(db, 'users', myUid, 'incomingRequests', targetUid)),
    getDoc(doc(db, 'users', myUid)),
    getDoc(doc(db, 'users', targetUid)),
  ]);

  if (alreadyFriend.exists()) throw new Error('already_friends');
  if (alreadyOutgoing.exists()) throw new Error('already_requested');

  const myUsername = (mySnap.data()?.username as string | undefined) ?? null;
  const theirUsername = (targetSnap.data()?.username as string | undefined) ?? targetUsername;

  // If they already sent us a request, auto-accept
  if (theyRequestedMe.exists()) {
    await acceptFriendRequest(myUid, targetUid);
    return;
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', myUid, 'outgoingRequests', targetUid), {
    toUid: targetUid,
    toUsername: theirUsername,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', targetUid, 'incomingRequests', myUid), {
    fromUid: myUid,
    fromUsername: myUsername,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function acceptFriendRequest(myUid: string, fromUid: string): Promise<void> {
  const [mySnap, incomingSnap] = await Promise.all([
    getDoc(doc(db, 'users', myUid)),
    getDoc(doc(db, 'users', myUid, 'incomingRequests', fromUid)),
  ]);
  const myUsername = (mySnap.data()?.username as string | undefined) ?? null;
  const fromUsername = (incomingSnap.data()?.fromUsername as string | undefined) ?? null;

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', myUid, 'friends', fromUid), { username: fromUsername, addedAt: serverTimestamp() });
  batch.set(doc(db, 'users', fromUid, 'friends', myUid), { username: myUsername, addedAt: serverTimestamp() });
  batch.delete(doc(db, 'users', myUid, 'incomingRequests', fromUid));
  batch.delete(doc(db, 'users', fromUid, 'outgoingRequests', myUid));
  await batch.commit();
}

export async function declineFriendRequest(myUid: string, fromUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', myUid, 'incomingRequests', fromUid));
  batch.delete(doc(db, 'users', fromUid, 'outgoingRequests', myUid));
  await batch.commit();
}

export async function cancelFriendRequest(myUid: string, toUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', myUid, 'outgoingRequests', toUid));
  batch.delete(doc(db, 'users', toUid, 'incomingRequests', myUid));
  await batch.commit();
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', myUid, 'friends', friendUid));
  batch.delete(doc(db, 'users', friendUid, 'friends', myUid));
  await batch.commit();
}

export async function getFriendDailyScores(
  dateStr: string,
  uids: string[],
): Promise<DailyLeaderboardEntry[]> {
  if (uids.length === 0) return [];
  const results = await Promise.all(uids.map((uid) => getDailyScore(uid, dateStr)));
  return results
    .filter((e): e is DailyLeaderboardEntry => e !== null)
    .sort((a, b) => b.pct - a.pct || (a.timeTaken ?? Infinity) - (b.timeTaken ?? Infinity));
}
