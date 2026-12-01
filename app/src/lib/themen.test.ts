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

import { personenSuchen } from './themen';
describe('Personensuche', () => {
  const m = [{ id: 'a', hilfe: ['Verbrenner'], interessen: [] }, { id: 'b', hilfe: [], interessen: ['Verbrennermotoren', 'Akku'] }, { id: 'c', hilfe: ['3D-Druck'], interessen: [] }];
  it('findet Helfer zuerst, auch mit Endungen', () => {
    expect(personenSuchen('Wer kennt sich mit Verbrennern aus?', m).map((p) => p.id)).toEqual(['a', 'b']);
    expect(personenSuchen('Wer hilft mir bei Akkus?', m).map((p) => p.id)).toEqual(['b']);
    expect(personenSuchen('Wer kann beim 3D-Druck helfen?', m).map((p) => p.id)).toEqual(['c']);
  });
  it('ignoriert Regelfragen', () => {
    expect(personenSuchen('Wann darf ich mit Verbrennern fliegen?', m)).toEqual([]);
  });
});
