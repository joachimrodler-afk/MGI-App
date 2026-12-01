import { useMemo, useState } from 'react';
import { MAX_STICHWORTE, saeubern } from '../lib/themen';
import { Icon } from './Icon';

/** Stichwort-Chips mit Vorschlägen: Enter, Komma oder Antippen eines Vorschlags fügt hinzu */
export function StichwortEingabe({ werte, setze, vorschlaege, label, platzhalter, farbe = 'himmel' }: {
  werte: string[]; setze: (w: string[]) => void; vorschlaege: string[]; label: string; platzhalter: string; farbe?: 'himmel' | 'gruen';
}) {
  const [text, setText] = useState('');
  const voll = werte.length >= MAX_STICHWORTE;
  const vorhanden = new Set(werte.map((w) => w.toLowerCase()));
  const passend = useMemo(() => {
    const q = text.trim().toLowerCase();
    return vorschlaege.filter((v) => !vorhanden.has(v.toLowerCase()) && (!q || v.toLowerCase().includes(q))).slice(0, q ? 8 : 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, vorschlaege, werte]);

  function dazu(t: string) {
    const s = saeubern(t);
    if (!s || voll || vorhanden.has(s.toLowerCase())) { setText(''); return; }
    setze([...werte, s]);
    setText('');
  }
  const chip = farbe === 'gruen'
    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-100'
    : 'bg-himmel-100 text-himmel-900 dark:bg-slate-700 dark:text-himmel-100';

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {werte.map((w) => (
          <span key={w} className={`inline-flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-sm font-semibold ${chip}`}>
            {w}
            <button type="button" onClick={() => setze(werte.filter((x) => x !== w))} className="rounded-full p-1 hover:bg-black/10" aria-label={`${w} entfernen`}>
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        {werte.length === 0 && <span className="text-sm text-slate-500">noch nichts eingetragen</span>}
      </div>
      {!voll && (
        <input className="eingabe" value={text} placeholder={platzhalter} maxLength={40} aria-label={label}
          onChange={(e) => { const v = e.target.value; if (v.endsWith(',')) dazu(v.slice(0, -1)); else setText(v); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); dazu(text); } }} />
      )}
      {!voll && passend.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {text.trim() && !passend.some((p) => p.toLowerCase() === text.trim().toLowerCase()) && (
            <button type="button" onClick={() => dazu(text)} className="rounded-full border border-dashed border-slate-400 px-2.5 py-1 text-xs font-semibold">+ „{saeubern(text)}“</button>
          )}
          {passend.map((p) => (
            <button key={p} type="button" onClick={() => dazu(p)} className="rounded-full border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700">+ {p}</button>
          ))}
        </div>
      )}
      {voll && <p className="text-xs text-slate-500">Maximal {MAX_STICHWORTE} Stichworte.</p>}
    </div>
  );
}
