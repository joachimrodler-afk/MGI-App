import { describe, expect, it } from 'vitest';
import { zeitTicks } from './Verlauf';

const H = 3600000, T = 86400000;
const t1 = new Date(2026, 10, 29, 19, 25).getTime();

describe('zeitTicks', () => {
  it('beschriftet auch einen erst eine Stunde alten Verlauf', () => {
    const t = zeitTicks(t1 - H, t1);
    expect(t.length).toBeGreaterThanOrEqual(3);
    expect(t.map((x) => x.text)).toContain('19 Uhr');
  });
  it('24 Stunden: volle Stunden, höchstens 8', () => {
    const t = zeitTicks(t1 - 24 * H, t1);
    expect(t.length).toBeGreaterThanOrEqual(4);
    expect(t.length).toBeLessThanOrEqual(8);
    expect(t.every((x) => x.text.endsWith('Uhr'))).toBe(true);
  });
  it('7 Tage: Wochentage', () => {
    const t = zeitTicks(t1 - 7 * T, t1);
    expect(t.length).toBe(7);
    expect(t[0].text).toMatch(/^[A-Z][a-z]\.?$/);
  });
  it('Jahr: Monate', () => {
    const t = zeitTicks(t1 - 365 * T, t1);
    expect(t.length).toBe(12);
  });
});
