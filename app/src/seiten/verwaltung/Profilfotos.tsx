import { useState } from 'react';
import { NurMitglied } from '../../components/Anmelden';
import { Profilbild } from '../../components/Profilbild';
import { Fehler, Hinweis, Knopf, Laden, Leer, Seite, useLaden } from '../../components/ui';
import { api } from '../../lib/api';
import { datumKurz } from '../../lib/helfer';
import type { OffenesProfilfoto } from '../../lib/model';

function Karte({ f, fertig }: { f: OffenesProfilfoto; fertig: () => void }) {
  const [gross, setGross] = useState('');
  const [grund, setGrund] = useState('');
  const [ablehnen, setAblehnen] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState('');
  const [vorname, ...rest] = f.name.split(' ');

  async function entscheiden(ok: boolean) {
    setSendet(true); setFehler('');
    try { await api('profilfoto_entscheiden', { id: f.id, ok, hinweis: grund }); fertig(); } catch (e) { setFehler((e as Error).message); setSendet(false); }
  }
  async function laden() {
    try { setGross(await api<string>('profilfoto_gross', { id: f.id, neu: true })); } catch (e) { setFehler((e as Error).message); }
  }

  return (
    <div className="karte space-y-3 p-4">
      <div className="flex items-center gap-4">
        <Profilbild src={f.neuMini} vorname={vorname} nachname={rest.join(' ')} groesse={80} onClick={() => void laden()} />
        <div className="flex-1">
          <p className="font-bold">{f.name}</p>
          <p className="text-sm text-slate-500">hochgeladen am {datumKurz(f.neuDatum)}</p>
          {f.mini && <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">bisher: <Profilbild src={f.mini} vorname={vorname} nachname={rest.join(' ')} groesse={28} /></p>}
        </div>
      </div>
      {gross && <img src={gross} alt={f.name} className="mx-auto aspect-square w-full max-w-xs rounded-2xl object-cover" />}
      {!gross && <Knopf art="leise" className="w-full" onClick={() => void laden()}>Foto groß ansehen</Knopf>}
      {ablehnen && (
        <input value={grund} onChange={(e) => setGrund(e.target.value)} maxLength={200} className="eingabe"
          placeholder="Grund (optional), z. B. „Bitte ein echtes Foto von dir“" />
      )}
      {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}
      <div className="grid grid-cols-2 gap-3">
        {ablehnen
          ? <Knopf art="gefahr" onClick={() => void entscheiden(false)} laedt={sendet}>Ablehnen senden</Knopf>
          : <Knopf art="gefahr" onClick={() => setAblehnen(true)} disabled={sendet}>Ablehnen</Knopf>}
        <Knopf onClick={() => void entscheiden(true)} laedt={sendet && !ablehnen}>Freigeben</Knopf>
      </div>
    </div>
  );
}

function Inhalt() {
  const { daten, fehler, laedt, neu } = useLaden(() => api<OffenesProfilfoto[]>('profilfotos_offen'));
  if (laedt && !daten) return <Laden />;
  if (fehler && !daten) return <Fehler fehler={fehler} nochmal={neu} />;
  return (
    <div className="space-y-4">
      <Hinweis>Bitte prüfen: echtes, gut erkennbares Foto der Person – kein Avatar, keine Grafik, kein fremdes Bild. Beim Ablehnen bekommt das Mitglied den Grund angezeigt.</Hinweis>
      {daten?.length ? daten.map((f) => <Karte key={f.id + f.neuDatum} f={f} fertig={neu} />) : <Leer>Keine Fotos warten auf Freigabe.</Leer>}
    </div>
  );
}

export default function Profilfotos() {
  return (
    <Seite titel="Profilfotos freigeben">
      <NurMitglied admin><Inhalt /></NurMitglied>
    </Seite>
  );
}
