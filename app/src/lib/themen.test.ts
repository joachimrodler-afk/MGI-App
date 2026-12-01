import { describe, expect, it } from 'vitest';
import { saeubern, themenUebersicht, vorschlaege } from './themen';

describe('Themen', () => {
  it('säubert Stichworte', () => {
    expect(saeubern('  F3A;\nKunstflug  ')).toBe('F3A Kunstflug');
    expect(saeubern('x'.repeat(40))).toHaveLength(30);
  });
  it('führt Vorschläge ohne Dubletten zusammen', () => {
    const v = vorschlaege([['segelflug', 'Hangflug'], ['Hangflug']]);
    expect(v.filter((x) => x.toLowerCase() === 'segelflug')).toEqual(['Segelflug']);
    expect(v).toContain('Hangflug');
  });
  it('baut die Themenübersicht', () => {
    const t = themenUebersicht([{ id: 'a', interessen: ['Segelflug'], hilfe: ['Akkus'] }, { id: 'b', interessen: ['segelflug'] }]);
    expect(t).toEqual([{ thema: 'Akkus', interesse: [], hilfe: ['a'] }, { thema: 'Segelflug', interesse: ['a', 'b'], hilfe: [] }]);
  });
});
