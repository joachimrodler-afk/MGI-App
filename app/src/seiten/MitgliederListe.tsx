import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { NurMitglied } from '../components/Anmelden';
import { Icon } from '../components/Icon';
import { Profilbild } from '../components/Profilbild';
import { Fehler, Laden, Leer, Seite, useLaden } from '../components/ui';
import { api } from '../lib/api';
import type { MitgliedKurz } from '../lib/model';
import { useSitzung } from '../lib/sitzung';
import { smsLink, telLink, whatsappLink } from '../lib/telefon';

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
    if (!m.mini) return;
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
            <li key={m.id}>
              <button type="button" onClick={() => void zeigen(m)} className="karte flex h-full w-full flex-col items-center gap-2 px-1 py-3 text-center">
                <Profilbild src={m.mini} vorname={m.vorname} nachname={m.nachname} groesse={72} />
                <span className="text-sm font-semibold leading-tight">{m.vorname}<br />{m.nachname}</span>
                {m.telefon && <Icon name="telefon" className="h-4 w-4 text-himmel-600" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-xs text-slate-500">
        Die Liste sehen nur angemeldete Mitglieder. Sie zeigt alle, die sich schon einmal in der App angemeldet haben. Dein Foto und deine Telefonnummer verwaltest du unter{' '}
        <Link to="/profilfoto" className="underline">Mein Profil</Link>.
      </p>
      {offen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6" onClick={() => setOffen(null)} role="dialog" aria-modal="true">
          <div className="w-full max-w-sm space-y-4 text-center text-white" onClick={(e) => e.stopPropagation()}>
            {offen.bild
              ? <img src={offen.bild} alt={`${offen.m.vorname} ${offen.m.nachname}`} className="aspect-square w-full rounded-2xl object-cover" />
              : <Profilbild vorname={offen.m.vorname} nachname={offen.m.nachname} groesse={160} className="mx-auto" />}
            <p className="text-xl font-bold">{offen.m.vorname} {offen.m.nachname}</p>
            {offen.m.telefon ? (
              <>
                <p className="text-lg">{offen.m.telefon}</p>
                <div className="grid grid-cols-3 gap-2">
                  <a href={telLink(offen.m.telefon)} className="flex flex-col items-center gap-1 rounded-xl bg-emerald-600 py-3 font-semibold"><Icon name="telefon" className="h-6 w-6" />Anrufen</a>
                  <a href={whatsappLink(offen.m.telefon)} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1 rounded-xl bg-[#25D366] py-3 font-semibold text-slate-900"><Icon name="sprechblase" className="h-6 w-6" />WhatsApp</a>
                  <a href={smsLink(offen.m.telefon)} className="flex flex-col items-center gap-1 rounded-xl bg-himmel-600 py-3 font-semibold"><Icon name="brief" className="h-6 w-6" />SMS</a>
                </div>
              </>
            ) : <p className="text-sm text-white/70">Keine Telefonnummer hinterlegt.</p>}
            <button type="button" onClick={() => setOffen(null)} className="w-full rounded-xl bg-white/15 py-3 font-semibold">Schließen</button>
          </div>
        </div>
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
