import { diffDays } from './date-utils';

export interface PlacedEntry<T> {
  entry: T;
  colStart: number; // 1-based grid column
  colEnd: number; // exclusive grid column
  lane: number; // 1-based row inside the van's track
}

export interface Layout<T> {
  placed: PlacedEntry<T>[];
  lanes: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Puts entries on a day grid. Entries that share a day go on separate lanes. */
export function layoutEntries<T extends { start: string; end: string }>(
  entries: T[],
  windowStart: string,
  days: number,
): Layout<T> {
  const sorted = [...entries].sort((a, b) => a.start.localeCompare(b.start));
  const laneEnds: number[] = [];
  const placed: PlacedEntry<T>[] = [];

  for (const entry of sorted) {
    const first = clamp(diffDays(windowStart, entry.start), 0, days - 1);
    const last = clamp(diffDays(windowStart, entry.end), first, days - 1);

    let lane = laneEnds.findIndex((end) => end < first);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(last);
    } else {
      laneEnds[lane] = last;
    }
    placed.push({ entry, colStart: first + 1, colEnd: last + 2, lane: lane + 1 });
  }

  return { placed, lanes: Math.max(1, laneEnds.length) };
}
