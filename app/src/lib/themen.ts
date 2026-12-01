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

// Personensuche (nur Demo-Modus; im echten Betrieb macht das das Backend mit derselben Logik)
const PERSONEN_FRAGE = /(^|[^a-zäöüß])(wer|wem|jemand|jemanden|ansprechpartner\w*|experte\w*|kennt|auskennt|auskennen|helfen|hilft|hilfe|fragen|erfahrung\w*|tipps?)([^a-zäöüß]|$)/i;
const STOPP = new Set(('wer wem wen jemand jemanden kennt kennen auskennt auskennen sich mit aus bei beim kann könnte koennte hilft helfen hilfe mir mich uns der die das den dem des ein eine einen einem einer und oder zu zum zur im in am an auf für fuer von vom über ueber ist sind hat haben gibt es noch frage fragen erfahrung erfahrungen tipps tipp ansprechpartner experte experten '
  + 'thema themen gut gute guten viel viele bitte mal was wie wo welche welcher welches mein meine meinem meinen').split(' '));
const worte = (t: string) => t.toLowerCase().split(/[^0-9a-zäöüß]+/).filter((w) => w && !STOPP.has(w));
function wortPasst(w: string, t: string) {
  if (w === t) return true;
  const kurz = Math.min(w.length, t.length);
  if (kurz < 4) return false;
  let n = 0;
  while (n < kurz && w[n] === t[n]) n++;
  return n >= Math.max(4, kurz - 2);
}
export function personenSuchen<M extends { interessen?: string[]; hilfe?: string[] }>(frage: string, mitglieder: M[]) {
  if (!PERSONEN_FRAGE.test(frage)) return [];
  const fw = worte(frage);
  const passt = (s: string) => worte(s).some((t) => fw.some((w) => wortPasst(w, t)));
  return mitglieder.map((m) => ({ ...m, hilfe: (m.hilfe ?? []).filter(passt), interessen: (m.interessen ?? []).filter(passt) }))
    .filter((p) => p.hilfe.length || p.interessen.length)
    .sort((a, b) => b.hilfe.length - a.hilfe.length || b.interessen.length - a.interessen.length).slice(0, 8);
}
