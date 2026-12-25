export type RingSlice = {
  /** How much of the ring this slice takes up, relative to the others. */
  weight: number;
  /** How much of the slice was won, 0 to 1. Null means not answered yet. */
  won: number | null;
};

const GAP = 2.5;

function arc(from: number, to: number): string {
  const point = (deg: number) => {
    const angle = ((deg - 90) * Math.PI) / 180;
    return `${(50 + 40 * Math.cos(angle)).toFixed(2)} ${(50 + 40 * Math.sin(angle)).toFixed(2)}`;
  };
  return `M${point(from)}A40 40 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

/** The Q that is Quizio's logo, progress bar and score. */
export default function Ring({
  slices,
  tail = false,
  label,
  className,
  children,
}: {
  slices: RingSlice[];
  tail?: boolean;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const total = slices.reduce((sum, s) => sum + s.weight, 0);
  const gap = slices.length > 1 ? GAP : 0.01;
  let won = '';
  let lost = '';
  let pending = '';
  let at = 0;
  for (const slice of slices) {
    const from = at + gap;
    at += (slice.weight / total) * 360;
    const to = at - gap;
    if (slice.won === null) { pending += arc(from, to); continue; }
    const split = from + (to - from) * slice.won;
    if (slice.won > 0) won += arc(from, split);
    if (slice.won < 1) lost += arc(split, to);
  }

  return (
    <div className={`relative aspect-square ${className ?? ''}`}>
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        fill="none"
        stroke="currentColor"
        {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      >
        {pending && <path d={pending} strokeOpacity={0.2} strokeWidth={14} />}
        {won && <path d={won} strokeWidth={14} />}
        {lost && <path d={lost} strokeWidth={3.5} />}
        {tail && <path d="M69 69 95 95" strokeWidth={14} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function marksToSlices(marks: (boolean | undefined)[], count: number): RingSlice[] {
  return Array.from({ length: count }, (_, i) => ({
    weight: 1,
    won: marks[i] === undefined ? null : marks[i] ? 1 : 0,
  }));
}

export function Logo() {
  return (
    <span className="flex items-center gap-1.5 text-2xl font-black tracking-tight">
      <svg viewBox="0 0 100 100" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={18} aria-hidden>
        <circle cx={50} cy={50} r={40} />
        <path d="M66 66 93 93" />
      </svg>
      quizio
    </span>
  );
}
