import { calculateDaysUntil, normalizeDate } from './date.util';

describe('date.util', () => {
  it('returns null for missing dates', () => {
    expect(calculateDaysUntil(null)).toBeNull();
    expect(calculateDaysUntil(undefined)).toBeNull();
  });

  it('calculates days until a future date', () => {
    const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const days = calculateDaysUntil(future);
    expect(days).toBeGreaterThanOrEqual(3);
    expect(days).toBeLessThanOrEqual(4);
  });

  it('normalizes valid and invalid dates', () => {
    expect(normalizeDate('2024-01-01')?.toISOString()).toContain('2024-01-01');
    expect(normalizeDate('not-a-date')).toBeNull();
    expect(normalizeDate(null)).toBeNull();
  });
});
