import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { NurMitglied } from '../components/Anmelden';
import { Icon } from '../components/Icon';
import { Profilbild } from '../components/Profilbild';
import { Fehler, Laden, Leer, Seite, useLaden } from '../components/ui';
import { api } from '../lib/api';
import type { MitgliedKurz } from '../lib/model';
import { useSitzung } from '../lib/sitzung';
import { smsLink, telLink, whatsappLink } from '../lib/telefon';
import { themenUebersicht } from '../lib/themen';
import { klassen } from '../lib/helfer';

function Inhalt() {
  const s = useSitzung()!;
  const { daten, fehler, laedt, neu } = useLaden(() => api<MitgliedKurz[]>('mitglieder_uebersicht'), [s.token]);
  const [suche, setSuche] = useState('');
  const [ansicht, setAnsicht] = useState<'personen' | 'themen'>('personen');
  const [param, setParam] = useSearchParams();
  const [offen, setOffen] = useState<{ m: MitgliedKurz; bild: string } | null>(null);

  const liste = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return (daten ?? []).filter((m) => !q || `${m.vorname} ${m.nachname} ${(m.interessen ?? []).join(' ')} ${(m.hilfe ?? []).join(' ')}`.toLowerCase().includes(q));
  }, [daten, suche]);
  const ich = daten?.find((m) => m.id === s.mitgliedId);
  const themen = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return themenUebersicht(daten ?? []).filter((t) => !q || t.thema.toLowerCase().includes(q));
  }, [daten, suche]);
  const nachId = useMemo(() => new Map((daten ?? []).map((m) => [m.id, m])), [daten]);
  const mitFoto = (daten ?? []).filter((m) => m.mini).length;

  async function zeigen(m: MitgliedKurz) {
    setOffen({ m, bild: m.mini });
    if (!m.mini) return;
    try { const b = await api<string>('profilfoto_gross', { id: m.id }); setOffen((o) => (o?.m.id === m.id ? { m, bild: b } : o)); } catch { /* Vorschau reicht */ }
  }

  // Link aus dem Assistenten: /mitglieder?id=… öffnet direkt das Profil
  useEffect(() => {
    const id = param.get('id');
    const m = id && daten?.find((x) => x.id === id);
    if (m) { void zeigen(m); setParam({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daten, param]);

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
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1 dark:bg-slate-800">
        {(['personen', 'themen'] as const).map((a) => (
          <button key={a} type="button" onClick={() => setAnsicht(a)}
            className={klassen('rounded-lg py-2 text-sm font-semibold', ansicht === a ? 'bg-white shadow dark:bg-slate-600' : 'text-slate-600 dark:text-slate-300')}>
            {a === 'personen' ? 'Personen' : 'Wer hilft bei …?'}
          </button>
        ))}
      </div>
      <label className="karte flex items-center gap-2 px-4">
        <Icon name="suche" className="h-5 w-5 text-slate-400" />
        <input value={suche} onChange={(e) => setSuche(e.target.value)}  placeholder={ansicht === 'personen' ? 'Name oder Stichwort suchen' : 'Thema suchen'} className="min-h-12 flex-1 bg-transparent outline-none" />
      </label>
      {ansicht === 'themen' ? (
        themen.length === 0 ? <Leer>{suche ? 'Kein passendes Thema.' : 'Noch hat niemand Interessen oder Hilfe eingetragen.'}</Leer> : (
          <ul className="space-y-3">
            {themen.map((t) => (
              <li key={t.thema} className="karte space-y-2 p-4">
                <p className="font-bold">{t.thema}</p>
                {t.hilfe.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-300">hilft</span>
                    {t.hilfe.map((id) => nachId.get(id)).filter(Boolean).map((m) => (
                      <button key={m!.id} type="button" onClick={() => void zeigen(m!)} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 py-0.5 pl-0.5 pr-2.5 text-sm font-semibold dark:bg-emerald-900/40">
                        <Profilbild src={m!.mini} vorname={m!.vorname} nachname={m!.nachname} groesse={24} />{m!.vorname} {m!.nachname}
                      </button>
                    ))}
                  </div>
                )}
                {t.interesse.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase text-himmel-700 dark:text-himmel-300">Interesse</span>
                    {t.interesse.map((id) => nachId.get(id)).filter(Boolean).map((m) => (
                      <button key={m!.id} type="button" onClick={() => void zeigen(m!)} className="inline-flex items-center gap-1.5 rounded-full bg-himmel-50 py-0.5 pl-0.5 pr-2.5 text-sm font-semibold dark:bg-slate-700">
                        <Profilbild src={m!.mini} vorname={m!.vorname} nachname={m!.nachname} groesse={24} />{m!.vorname} {m!.nachname}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )
      ) : <>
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
      </>}
      <p className="px-1 text-xs text-slate-500">
        Die Liste sehen nur angemeldete Mitglieder. Sie zeigt alle, die sich schon einmal in der App angemeldet haben. Dein Foto, deine Telefonnummer und deine Interessen verwaltest du unter{' '}
        <Link to="/profilfoto" className="underline">Mein Profil</Link>.
      </p>
      {offen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 p-6" onClick={() => setOffen(null)} role="dialog" aria-modal="true">
          <div className="my-auto w-full max-w-sm space-y-4 text-center text-white" onClick={(e) => e.stopPropagation()}>
            {offen.bild
              ? <img src={offen.bild} alt={`${offen.m.vorname} ${offen.m.nachname}`} className="mx-auto aspect-square max-h-[45vh] w-full rounded-2xl object-cover" />
              : <Profilbild vorname={offen.m.vorname} nachname={offen.m.nachname} groesse={160} className="mx-auto" />}
            <p className="text-xl font-bold">{offen.m.vorname} {offen.m.nachname}</p>
            {(offen.m.hilfe?.length ?? 0) > 0 && (
              <div className="space-y-1.5 text-left">
                <p className="text-xs font-semibold uppercase text-emerald-300">Kann helfen bei</p>
                <div className="flex flex-wrap gap-1.5">{offen.m.hilfe!.map((t) => <span key={t} className="rounded-full bg-emerald-600 px-2.5 py-1 text-sm font-semibold">{t}</span>)}</div>
              </div>
            )}
            {(offen.m.interessen?.length ?? 0) > 0 && (
              <div className="space-y-1.5 text-left">
                <p className="text-xs font-semibold uppercase text-himmel-200">Interessen</p>
                <div className="flex flex-wrap gap-1.5">{offen.m.interessen!.map((t) => <span key={t} className="rounded-full bg-white/15 px-2.5 py-1 text-sm font-semibold">{t}</span>)}</div>
              </div>
            )}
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
