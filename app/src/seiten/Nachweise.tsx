import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NurMitglied } from '../components/Anmelden';
import { Feld, Fehler, Hinweis, Knopf, Laden, Seite, useLaden } from '../components/ui';
import { api } from '../lib/api';
import { klassen } from '../lib/helfer';
import type { Nachweise as N } from '../lib/model';
import { pushStatus } from '../lib/push';
import { useSitzung } from '../lib/sitzung';

// Nur auf diesem Gerät gespeichert, nicht beim Verein
const EID_KEY = 'mgi.eid-nummer';
const VERS_KEY = 'mgi.versicherung';

/** Portal des LBA: Registrierung, e-ID, eigene Daten ändern und EU-Kompetenznachweis A1/A3 */
const LBA_PORTAL = 'https://uas-registration.lba-openuav.de/';
const VERSICHERER = ['DMFV', 'DAeC', 'MFSD', 'andere'] as const;

interface Versicherung { versicherer: string; name: string; nummer: string }

function versicherungLesen(): Versicherung {
  try { return { versicherer: '', name: '', nummer: '', ...JSON.parse(localStorage.getItem(VERS_KEY) ?? '{}') }; }
  catch { return { versicherer: '', name: '', nummer: '' }; }
}

function status(datum?: string) {
  if (!datum) return null;
  const tage = Math.round((new Date(datum).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (tage < 0) return { text: 'abgelaufen', farbe: 'bg-mgi-rot text-white' };
  if (tage <= 30) return { text: `noch ${tage} Tage`, farbe: 'bg-sonne text-tinte' };
  return { text: 'gültig', farbe: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' };
}

function LbaLink({ children }: { children: React.ReactNode }) {
  return <a href={LBA_PORTAL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{children}</a>;
}

function DatumKarte({ titel, wert, setzen, hilfe, children }: { titel: string; wert?: string; setzen: (v: string) => void; hilfe: string; children?: React.ReactNode }) {
  const st = status(wert);
  return (
    <div className="karte space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{titel}</h2>
        {st && <span className={klassen('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold', st.farbe)}>{st.text}</span>}
      </div>
      {children}
      <Feld label="Gültig bis" hilfe={hilfe}>
        <input type="date" className="eingabe" value={wert ?? ''} onChange={(e) => setzen(e.target.value)} />
      </Feld>
    </div>
  );
}

function Inhalt() {
  const s = useSitzung()!;
  const { daten, fehler, laedt, neu } = useLaden(() => api<N>('nachweise'), [s.token]);
  const [werte, setWerte] = useState<N>({});
  const [eid, setEid] = useState(() => localStorage.getItem(EID_KEY) ?? '');
  const [vers, setVers] = useState<Versicherung>(versicherungLesen);
  const [gespeichert, setGespeichert] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler2, setFehler2] = useState('');
  useEffect(() => { if (daten) setWerte(daten); }, [daten]);

  async function speichern(e: React.FormEvent) {
    e.preventDefault();
    setSendet(true);
    setFehler2('');
    try {
      setWerte(await api<N>('nachweise_speichern', { kenntnisnachweis: werte.kenntnisnachweis ?? '', verband: werte.verband ?? '' }));
      localStorage.setItem(EID_KEY, eid);
      localStorage.setItem(VERS_KEY, JSON.stringify(vers));
      setGespeichert(true);
      setTimeout(() => setGespeichert(false), 3000);
    } catch (err) {
      setFehler2((err as Error).message);
    } finally {
      setSendet(false);
    }
  }

  if (laedt && !daten) return <Laden />;
  return (
    <form onSubmit={speichern} className="space-y-4">
      {fehler && <Fehler fehler={fehler} nochmal={neu} />}

      <DatumKarte titel="Kompetenznachweis für Fernpiloten (A1/A3)" wert={werte.kenntnisnachweis}
        setzen={(v) => setWerte({ ...werte, kenntnisnachweis: v })} hilfe="Der EU-Kompetenznachweis gilt 5 Jahre und steht in deinem LBA-Konto.">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Empfohlen: Lehrgang und Prüfung online im <LbaLink>UAS-Betreiber-Portal des LBA</LbaLink> machen. Der Nachweis wird dort abgelegt und gilt EU-weit.
        </p>
      </DatumKarte>

      <DatumKarte titel="Kenntnisnachweis des Verbands (optional)" wert={werte.verband}
        setzen={(v) => setWerte({ ...werte, verband: v })} hilfe="Ablaufdatum, falls du noch einen hast">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Der Kenntnisnachweis des DMFV gilt seit 2024 nicht mehr EU-weit, sondern nur noch im Verband.
        </p>
      </DatumKarte>

      <div className="karte space-y-3 p-4">
        <h2 className="font-bold">e-ID / Betreiber-Registrierung (LBA)</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Die e-ID läuft nicht ab. Halte deine Daten (z. B. Adresse nach einem Umzug) im <LbaLink>UAS-Betreiber-Portal</LbaLink> aktuell.
        </p>
        <Feld label="Meine e-ID-Nummer (Notiz für den Modell-Aufkleber)" hilfe="Auf das Modell gehört nur der Teil vor dem Bindestrich – die 3 Zeichen danach sind geheim.">
          <input className="eingabe font-mono" value={eid} onChange={(e) => setEid(e.target.value.toUpperCase())} placeholder="DEU…" maxLength={30} />
        </Feld>
      </div>

      <div className="karte space-y-3 p-4">
        <h2 className="font-bold">Versicherung</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Modellflug-Haftpflicht mit mindestens 2 Mio. € (Flugbetriebsordnung).</p>
        <Feld label="Versichert über">
          <select className="eingabe" value={vers.versicherer} onChange={(e) => setVers({ ...vers, versicherer: e.target.value })}>
            <option value="">– bitte wählen –</option>
            {VERSICHERER.map((v) => <option key={v} value={v}>{v === 'andere' ? 'andere Versicherung' : `${v} (über die Mitgliedschaft)`}</option>)}
          </select>
        </Feld>
        {vers.versicherer === 'andere' && (
          <Feld label="Name der Versicherung">
            <input className="eingabe" value={vers.name} onChange={(e) => setVers({ ...vers, name: e.target.value })} maxLength={60} />
          </Feld>
        )}
        <Feld label="Versicherungs- oder Mitgliedsnummer">
          <input className="eingabe font-mono" value={vers.nummer} onChange={(e) => setVers({ ...vers, nummer: e.target.value })} maxLength={40} />
        </Feld>
      </div>

      {fehler2 && <Fehler fehler={fehler2} />}
      {gespeichert && <Hinweis art="ok">Gespeichert.</Hinweis>}
      <Knopf type="submit" className="w-full" laedt={sendet}>Speichern</Knopf>
      <Hinweis>
        Für die Nachweise bekommst du 30 und 7 Tage vor Ablauf eine Push-Erinnerung{!pushStatus().token && <> – dafür bitte <Link to="/konto" className="font-semibold underline">Push-Nachrichten einschalten</Link></>}.
        Beim Verein werden nur die Ablaufdaten gespeichert. e-ID und Versicherung bleiben nur auf diesem Gerät. Die App zeigt nichts davon anderen Mitgliedern.
      </Hinweis>
    </form>
  );
}

export default function Nachweise() {
  return (
    <Seite titel="Meine Nachweise">
      <NurMitglied><Inhalt /></NurMitglied>
    </Seite>
  );
}
