import { diffDays, mondayOfIso, parseIso, shiftIso } from './date-utils';

describe('date utils', () => {
  it('finds the Monday of the week', () => {
    expect(mondayOfIso('2026-12-02')).toBe('2026-11-30'); // Wednesday
    expect(mondayOfIso('2026-11-30')).toBe('2026-11-30'); // already Monday
    expect(mondayOfIso('2026-12-06')).toBe('2026-11-30'); // Sunday belongs to the week before
  });

  it('shifts across month and year ends', () => {
    expect(shiftIso('2026-12-30', 5)).toBe('2027-01-04');
    expect(shiftIso('2026-12-01', -1)).toBe('2026-11-30');
  });

  it('counts whole days and ignores the time of day', () => {
    expect(diffDays('2026-12-01', '2026-12-15')).toBe(14);
    expect(diffDays('2026-12-01', '2026-12-03T23:59:00')).toBe(2);
    expect(diffDays('2026-12-05', '2026-12-01')).toBe(-4);
  });

  it('reads a date without shifting it to another day', () => {
    const d = parseIso('2026-12-31');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 31]);
  });
});
