import { layoutEntries } from './schedule-layout';

const entry = (start: string, end: string) => ({ start, end });
const WINDOW = '2026-12-01';

describe('layoutEntries', () => {
  it('puts a one-day entry in its own column', () => {
    const { placed, lanes } = layoutEntries(
      [entry('2026-12-02T08:00:00', '2026-12-02T18:00:00')],
      WINDOW,
      14,
    );

    expect(placed[0].colStart).toBe(2);
    expect(placed[0].colEnd).toBe(3);
    expect(placed[0].lane).toBe(1);
    expect(lanes).toBe(1);
  });

  it('spans every day of a multi-day entry', () => {
    const { placed } = layoutEntries(
      [entry('2026-12-02T08:00:00', '2026-12-04T18:00:00')],
      WINDOW,
      14,
    );

    expect(placed[0].colStart).toBe(2);
    expect(placed[0].colEnd).toBe(5);
  });

  it('puts overlapping entries on different lanes', () => {
    const { placed, lanes } = layoutEntries(
      [
        entry('2026-12-02T08:00:00', '2026-12-04T18:00:00'),
        entry('2026-12-03T08:00:00', '2026-12-05T18:00:00'),
      ],
      WINDOW,
      14,
    );

    expect(placed.map((p) => p.lane)).toEqual([1, 2]);
    expect(lanes).toBe(2);
  });

  it('re-uses a lane once the earlier entry is over', () => {
    const { placed, lanes } = layoutEntries(
      [
        entry('2026-12-02T08:00:00', '2026-12-03T18:00:00'),
        entry('2026-12-04T08:00:00', '2026-12-05T18:00:00'),
      ],
      WINDOW,
      14,
    );

    expect(placed.map((p) => p.lane)).toEqual([1, 1]);
    expect(lanes).toBe(1);
  });

  it('separates a trip that ends and one that starts on the same day', () => {
    const { lanes } = layoutEntries(
      [
        entry('2026-12-02T08:00:00', '2026-12-02T18:00:00'),
        entry('2026-12-02T18:30:00', '2026-12-03T10:00:00'),
      ],
      WINDOW,
      14,
    );

    expect(lanes).toBe(2);
  });

  it('clips an entry that runs past either edge of the window', () => {
    const { placed } = layoutEntries(
      [entry('2026-11-28T08:00:00', '2026-12-20T18:00:00')],
      WINDOW,
      14,
    );

    expect(placed[0].colStart).toBe(1);
    expect(placed[0].colEnd).toBe(15);
  });

  it('sorts the entries before placing them', () => {
    const { placed } = layoutEntries(
      [
        entry('2026-12-06T08:00:00', '2026-12-06T18:00:00'),
        entry('2026-12-02T08:00:00', '2026-12-02T18:00:00'),
      ],
      WINDOW,
      14,
    );

    expect(placed[0].colStart).toBe(2);
    expect(placed.every((p) => p.lane === 1)).toBe(true);
  });
});
