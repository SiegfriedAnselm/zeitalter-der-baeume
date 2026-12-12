// Runde 3, Phase 7: Darstellung „Nach Tageszeit“ (Plan 6.5, Punkt 4) – grob nach Datum, ohne Standort.
import { describe, expect, it } from 'vitest';
import { isDaytime, sunTimes } from '../src/ui/daylight';

describe('Nach Tageszeit', () => {
  it('im Winter kurze, im Sommer lange Tage (Mitteleuropa)', () => {
    const w = sunTimes(new Date(2026, 11, 21, 12));
    const s = sunTimes(new Date(2026, 5, 21, 12));
    expect(w.set - w.rise).toBeGreaterThan(7.5);
    expect(w.set - w.rise).toBeLessThan(9);
    expect(s.set - s.rise).toBeGreaterThan(15.5);
    expect(s.set - s.rise).toBeLessThan(17);
  });

  it('mittags hell, nachts dunkel, im Dezember um 17 Uhr schon dunkel', () => {
    expect(isDaytime(new Date(2026, 11, 12, 12, 0))).toBe(true);
    expect(isDaytime(new Date(2026, 11, 12, 2, 0))).toBe(false);
    expect(isDaytime(new Date(2026, 11, 12, 17, 30))).toBe(false);
    expect(isDaytime(new Date(2026, 6, 1, 20, 30))).toBe(true);
  });
});
