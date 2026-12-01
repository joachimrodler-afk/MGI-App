/** Startvorschläge für Interessen und „Wo kann ich helfen?“ */
export const START_THEMEN = [
  'Segelflug', 'Motorflug', 'Hubschrauber', 'Drohnen/FPV', 'Schiffsmodelle', 'Elektroantrieb', 'Verbrenner',
  'Akkus & Laden', 'Fernsteuerung programmieren', '3D-Druck', 'Bauen & Reparieren', 'Einfliegen/Fluglehrer',
];

export const MAX_STICHWORTE = 12;
export const MAX_LAENGE = 30;

export function saeubern(t: string) {
  return t.replace(/[;\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_LAENGE);
}

/** Alle bekannten Stichworte: Startthemen + von Mitgliedern verwendete, ohne Dubletten (Groß-/Kleinschreibung egal) */
export function vorschlaege(listen: string[][]): string[] {
  const m = new Map<string, string>();
  for (const t of [...START_THEMEN, ...listen.flat()]) {
    const s = saeubern(t);
    if (s && !m.has(s.toLowerCase())) m.set(s.toLowerCase(), s);
  }
  return [...m.values()].sort((a, b) => a.localeCompare(b, 'de'));
}

export interface ThemaEintrag { thema: string; interesse: string[]; hilfe: string[] }

/** Themenübersicht: je Stichwort die Mitglieder-IDs mit Interesse bzw. Hilfeangebot */
export function themenUebersicht(mitglieder: { id: string; interessen?: string[]; hilfe?: string[] }[]): ThemaEintrag[] {
  const m = new Map<string, ThemaEintrag>();
  const eintrag = (t: string) => {
    const k = t.toLowerCase();
    if (!m.has(k)) m.set(k, { thema: t, interesse: [], hilfe: [] });
    return m.get(k)!;
  };
  for (const p of mitglieder) {
    for (const t of p.interessen ?? []) eintrag(t).interesse.push(p.id);
    for (const t of p.hilfe ?? []) eintrag(t).hilfe.push(p.id);
  }
  return [...m.values()].sort((a, b) => a.thema.localeCompare(b.thema, 'de'));
}
