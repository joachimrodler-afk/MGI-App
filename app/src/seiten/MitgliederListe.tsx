import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { NurMitglied } from '../components/Anmelden';
import { Icon } from '../components/Icon';
import { Profilbild } from '../components/Profilbild';
import { Fehler, Laden, Leer, Seite, useLaden } from '../components/ui';
import { api } from '../lib/api';
import type { MitgliedKurz } from '../lib/model';
import { useSitzung } from '../lib/sitzung';

function Inhalt() {
  const s = useSitzung()!;
  const { daten, fehler, laedt, neu } = useLaden(() => api<MitgliedKurz[]>('mitglieder_uebersicht'), [s.token]);
  const [suche, setSuche] = useState('');
  const [offen, setOffen] = useState<{ m: MitgliedKurz; bild: string } | null>(null);

  const liste = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return (daten ?? []).filter((m) => !q || `${m.vorname} ${m.nachname}`.toLowerCase().includes(q));
  }, [daten, suche]);
  const ich = daten?.find((m) => m.id === s.mitgliedId);
  const mitFoto = (daten ?? []).filter((m) => m.mini).length;

  async function zeigen(m: MitgliedKurz) {
    setOffen({ m, bild: m.mini });
    try { const b = await api<string>('profilfoto_gross', { id: m.id }); setOffen((o) => (o?.m.id === m.id ? { m, bild: b } : o)); } catch { /* Vorschau reicht */ }
  }

  if (laedt && !daten) return <Laden />;
  if (fehler && !daten) return <Fehler fehler={fehler} nochmal={neu} />;
  return (
    <div className="space-y-4">
      {ich && !ich.mini && (
        <Link to="/profilfoto" className="karte flex items-center gap-3 p-4">
          <Icon name="kamera" className="h-6 w-6 text-mgi-rot" />
          <span className="flex-1 text-sm"><b>Zeig dich den anderen:</b> Profilfoto aufnehmen</span>
          <Icon name="rechts" className="h-5 w-5 text-slate-400" />
        </Link>
      )}
      <label className="karte flex items-center gap-2 px-4">
        <Icon name="suche" className="h-5 w-5 text-slate-400" />
        <input value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name suchen" className="min-h-12 flex-1 bg-transparent outline-none" />
      </label>
      <p className="px-1 text-sm text-slate-500">{daten?.length ?? 0} Mitglieder in der App · {mitFoto} mit Foto</p>
      {liste.length === 0 ? <Leer>Niemand gefunden.</Leer> : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {liste.map((m) => (
            <li key={m.id} className="karte flex flex-col items-center gap-2 px-1 py-3 text-center">
              <Profilbild src={m.mini} vorname={m.vorname} nachname={m.nachname} groesse={72} onClick={m.mini ? () => void zeigen(m) : undefined} />
              <span className="text-sm font-semibold leading-tight">{m.vorname}<br />{m.nachname}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-xs text-slate-500">
        Die Liste sehen nur angemeldete Mitglieder. Sie zeigt alle, die sich schon einmal in der App angemeldet haben. Dein eigenes Foto verwaltest du unter{' '}
        <Link to="/profilfoto" className="underline">Mein Profilfoto</Link>.
      </p>
      {offen && (
        <button type="button" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-white" onClick={() => setOffen(null)} aria-label="Schließen">
          <img src={offen.bild} alt={`${offen.m.vorname} ${offen.m.nachname}`} className="aspect-square w-full max-w-sm rounded-2xl object-cover" />
          <span className="text-lg font-bold">{offen.m.vorname} {offen.m.nachname}</span>
        </button>
      )}
    </div>
  );
}

export default function MitgliederListe() {
  return (
    <Seite titel="Mitglieder">
      <NurMitglied><Inhalt /></NurMitglied>
    </Seite>
  );
}
