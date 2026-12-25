'use client';

import { useEffect, useState } from 'react';
import { getTodayUTC } from './daily';

// Quiz days run midnight to midnight UTC, so every date here is read as UTC.

function utcDate(dateStr: string): Date {
  return new Date(`${dateStr}T12:00:00Z`);
}

export function weekdayName(dateStr: string): string {
  return utcDate(dateStr).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

export function monthDay(dateStr: string): string {
  return utcDate(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export function dayColor(dateStr: string): string {
  return `var(--day-${utcDate(dateStr).getUTCDay()})`;
}

export function addDays(dateStr: string, days: number): string {
  const d = utcDate(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday to Sunday of the week that holds this date. */
export function weekOf(dateStr: string): string[] {
  const sinceMonday = (utcDate(dateStr).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(dateStr, i - sinceMonday));
}

/** When the next quiz opens, in the player's own time. */
export function nextQuizTime(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** Today's quiz date. Null until the page is running in the browser. */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => { setToday(getTodayUTC()); }, []);
  return today;
}
