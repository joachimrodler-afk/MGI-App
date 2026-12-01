import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NurMitglied } from '../components/Anmelden';
import { Icon } from '../components/Icon';
import { Profilbild } from '../components/Profilbild';
import { Fehler, Hinweis, Knopf, Laden, Seite, useLaden } from '../components/ui';
import { api } from '../lib/api';
import { bewerte, gesichterFinden, type Gesicht } from '../lib/gesicht';
import { datumKurz } from '../lib/helfer';
import type { MeinProfilfoto } from '../lib/model';
import { alsJpeg, begrenzen, einlesen, GROSS, MINI, startAusschnitt, zuschneiden, type Ausschnitt } from '../lib/profilbild';
import { useSitzung } from '../lib/sitzung';
import { StichwortEingabe } from '../components/StichwortEingabe';
import { vorschlaege } from '../lib/themen';
import type { MitgliedKurz } from '../lib/model';

/** Freiwillige Telefonnummer – sichtbar für alle angemeldeten Mitglieder */
function TelefonKarte({ wert, gespeichert }: { wert: string; gespeichert: (p: MeinProfilfoto) => void }) {
  const [t, setT] = useState(wert);
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setT(wert), [wert]);
  async function speichern(e: React.FormEvent) {
    e.preventDefault();
    setSendet(true); setMeldung(null);
    try {
      gespeichert(await api<MeinProfilfoto>('telefon_speichern', { telefon: t }));
      setMeldung({ ok: true, text: t.trim() ? 'Gespeichert.' : 'Telefonnummer entfernt.' });
    } catch (x) { setMeldung({ ok: false, text: (x as Error).message }); } finally { setSendet(false); }
  }
  return (
    <form onSubmit={speichern} className="karte space-y-3 p-4">
      <h2 className="font-bold">Telefonnummer (freiwillig)</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">Alle angemeldeten Mitglieder sehen sie in der Mitgliederliste und können dich anrufen, per WhatsApp oder SMS erreichen. Feld leeren und speichern entfernt sie.</p>
      <div className="flex gap-2">
        <input type="tel" inputMode="tel" autoComplete="tel" className="eingabe flex-1" value={t} onChange={(e) => setT(e.target.value)} placeholder="z. B. 0170 1234567" maxLength={30} aria-label="Telefonnummer" />
        <Knopf type="submit" laedt={sendet} disabled={t.trim() === wert}>Speichern</Knopf>
      </div>
      {meldung && <Hinweis art={meldung.ok ? 'ok' : 'fehler'}>{meldung.text}</Hinweis>}
    </form>
  );
}

/** Interessengebiete und „Wo kann ich helfen?“ – sichtbar für alle angemeldeten Mitglieder */
function ThemenKarte({ ich, gespeichert }: { ich: MeinProfilfoto; gespeichert: (p: MeinProfilfoto) => void }) {
  const [interessen, setInteressen] = useState(ich.interessen ?? []);
  const [hilfe, setHilfe] = useState(ich.hilfe ?? []);
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [andere, setAndere] = useState<string[][]>([]);
  useEffect(() => { api<MitgliedKurz[]>('mitglieder_uebersicht').then((l) => setAndere(l.flatMap((m) => [m.interessen ?? [], m.hilfe ?? []]))).catch(() => {}); }, []);
  const vor = useMemo(() => vorschlaege(andere), [andere]);
  const geaendert = JSON.stringify([interessen, hilfe]) !== JSON.stringify([ich.interessen ?? [], ich.hilfe ?? []]);
  async function speichern() {
    setSendet(true); setMeldung(null);
    try { gespeichert(await api<MeinProfilfoto>('themen_speichern', { interessen, hilfe })); setMeldung({ ok: true, text: 'Gespeichert.' }); }
    catch (x) { setMeldung({ ok: false, text: (x as Error).message }); } finally { setSendet(false); }
  }
  return (
    <div className="karte space-y-4 p-4">
      <div>
        <h2 className="font-bold">Interessen & Wissen</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Stichworte eintippen (Enter oder Komma) oder Vorschlag antippen. Alle angemeldeten Mitglieder sehen sie in der Mitgliederliste.</p>
      </div>
      <StichwortEingabe label="Meine Interessengebiete – zum Erfahrungsaustausch" werte={interessen} setze={setInteressen} vorschlaege={vor} platzhalter="z. B. Segelflug" />
      <StichwortEingabe label="Wo kann ich helfen? – dazu darf man mich fragen" werte={hilfe} setze={setHilfe} vorschlaege={vor} platzhalter="z. B. Akkus & Laden" farbe="gruen" />
      {meldung && <Hinweis art={meldung.ok ? 'ok' : 'fehler'}>{meldung.text}</Hinweis>}
      <Knopf className="w-full" onClick={speichern} laedt={sendet} disabled={!geaendert}>Speichern</Knopf>
    </div>
  );
}

const ANZEIGE = 300; // Kantenlänge des Zuschnitt-Fensters in CSS-Pixeln

/** Zuschnitt: verschieben (ein Finger / Maus), zoomen (zwei Finger, Mausrad, Schieberegler) */
function Zuschnitt({ bild, wert, setze }: { bild: HTMLCanvasElement; wert: Ausschnitt; setze: (a: Ausschnitt) => void }) {
  const leinwand = useRef<HTMLCanvasElement>(null);
  const zeiger = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ a: Ausschnitt; abstand: number; mitte: { x: number; y: number } } | null>(null);
  const maxKante = Math.min(bild.width, bild.height);
  const minKante = Math.max(80, maxKante * 0.15);

  useEffect(() => {
    const c = leinwand.current!;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = c.height = ANZEIGE * dpr;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bild, wert.cx - wert.kante / 2, wert.cy - wert.kante / 2, wert.kante, wert.kante, 0, 0, c.width, c.height);
  }, [bild, wert]);

  const neu = (a: Ausschnitt) => setze(begrenzen({ ...a, kante: Math.min(maxKante, Math.max(minKante, a.kante)) }, bild.width, bild.height));
  const punkte = () => [...zeiger.current.values()];
  const mitteVon = (p: { x: number; y: number }[]) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });
  const abstandVon = (p: { x: number; y: number }[]) => (p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y));
  const merken = () => { const p = punkte(); start.current = { a: wert, abstand: abstandVon(p), mitte: mitteVon(p) }; };

  function runter(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    merken();
  }
  function bewegen(e: React.PointerEvent) {
    if (!zeiger.current.has(e.pointerId) || !start.current) return;
    zeiger.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = punkte(); const s = start.current;
    const m = mitteVon(p);
    let kante = s.a.kante;
    if (p.length >= 2 && s.abstand > 0) kante = s.a.kante * (s.abstand / Math.max(10, abstandVon(p)));
    const f = s.a.kante / ANZEIGE;
    neu({ kante, cx: s.a.cx - (m.x - s.mitte.x) * f, cy: s.a.cy - (m.y - s.mitte.y) * f });
  }
  function hoch(e: React.PointerEvent) { zeiger.current.delete(e.pointerId); merken(); }

  const zoom = maxKante === minKante ? 0 : (maxKante - wert.kante) / (maxKante - minKante);
  return (
    <div className="space-y-3">
      <div className="relative mx-auto touch-none select-none overflow-hidden rounded-2xl bg-slate-900" style={{ width: ANZEIGE, height: ANZEIGE }}
        onPointerDown={runter} onPointerMove={bewegen} onPointerUp={hoch} onPointerCancel={hoch}
        onWheel={(e) => neu({ ...wert, kante: wert.kante * (e.deltaY > 0 ? 1.08 : 0.92) })}>
        <canvas ref={leinwand} style={{ width: ANZEIGE, height: ANZEIGE }} className="block" />
        {/* runde Maske: so erscheint das Foto in der Mitgliederliste */}
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle at center, transparent 49.5%, rgba(15,23,42,0.55) 50%)' }} />
        <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80" />
      </div>
      <label className="flex items-center gap-3 px-2 text-sm text-slate-600 dark:text-slate-300">
        <Icon name="minus" className="h-4 w-4" />
        <input type="range" min={0} max={1} step={0.01} value={zoom} aria-label="Zoom"
          onChange={(e) => neu({ ...wert, kante: maxKante - Number(e.target.value) * (maxKante - minKante) })} className="flex-1 accent-mgi-rot" />
        <Icon name="plus" className="h-4 w-4" />
      </label>
      <p className="text-center text-xs text-slate-500">Mit einem Finger verschieben, mit zwei Fingern oder dem Regler zoomen.</p>
    </div>
  );
}

type Schritt =
  | { art: 'aus' }
  | { art: 'pruefen' }
  | { art: 'fehler'; text: string }
  | { art: 'zuschnitt'; bild: HTMLCanvasElement; ausschnitt: Ausschnitt; gesicht?: Gesicht; ohnePruefung?: boolean };

function Inhalt() {
  const s = useSitzung()!;
  const { daten, fehler, laedt, neu } = useLaden(() => api<MeinProfilfoto>('profilfoto_ich'), [s.token]);
  const [ich, setIch] = useState<MeinProfilfoto | null>(null);
  const [zustimmung, setZustimmung] = useState(false);
  const [schritt, setSchritt] = useState<Schritt>({ art: 'aus' });
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState('');
  const [gross, setGross] = useState('');
  const kamera = useRef<HTMLInputElement>(null);
  const galerie = useRef<HTMLInputElement>(null);
  useEffect(() => { if (daten) setIch(daten); }, [daten]);

  const [vorname, ...rest] = s.name.split(' ');
  const nachname = rest.join(' ');
  const einwilligung = !!ich?.einwilligung || zustimmung;

  async function gewaehlt(liste: FileList | null) {
    const datei = liste?.[0];
    if (kamera.current) kamera.current.value = '';
    if (galerie.current) galerie.current.value = '';
    if (!datei) return;
    setMeldung('');
    setSchritt({ art: 'pruefen' });
    try {
      const bild = await einlesen(datei);
      let gesichter: Gesicht[];
      try {
        gesichter = await gesichterFinden(bild);
      } catch {
        // Erkennung nicht verfügbar (z. B. altes Gerät) – der Vorstand prüft bei der Freigabe ohnehin
        setSchritt({ art: 'zuschnitt', bild, ausschnitt: startAusschnitt(bild.width, bild.height), ohnePruefung: true });
        return;
      }
      const p = bewerte(gesichter, bild.width, bild.height);
      if (!p.ok) { setSchritt({ art: 'fehler', text: p.grund }); return; }
      setSchritt({ art: 'zuschnitt', bild, ausschnitt: startAusschnitt(bild.width, bild.height, p.gesicht), gesicht: p.gesicht });
    } catch (e) {
      setSchritt({ art: 'fehler', text: (e as Error).message });
    }
  }

  async function speichern() {
    if (schritt.art !== 'zuschnitt') return;
    setSendet(true); setMeldung('');
    try {
      const gr = zuschneiden(schritt.bild, schritt.ausschnitt, GROSS);
      if (!schritt.ohnePruefung) {
        const p = bewerte(await gesichterFinden(gr), GROSS, GROSS, 0.2);
        if (!p.ok) { setMeldung(p.grund.startsWith('Dein Gesicht ist zu klein') ? 'Im Ausschnitt ist dein Gesicht zu klein – bitte etwas heranzoomen.' : 'Im gewählten Ausschnitt ist kein Gesicht zu sehen – bitte das Gesicht in den Kreis schieben.'); setSendet(false); return; }
      }
      const bild = alsJpeg(gr, 380000).replace(/^data:image\/jpeg;base64,/, '');
      const mini = alsJpeg(zuschneiden(schritt.bild, schritt.ausschnitt, MINI), 40000, 0.8);
      setIch(await api<MeinProfilfoto>('profilfoto_speichern', { bild, mini, einwilligung: true }));
      setSchritt({ art: 'aus' });
      setMeldung('ok');
    } catch (e) {
      setMeldung((e as Error).message);
    } finally {
      setSendet(false);
    }
  }

  async function loeschen() {
    if (!confirm('Dein Profilfoto (und ein wartendes Foto) wirklich löschen? Deine Einwilligung wird damit zurückgenommen.')) return;
    setSendet(true);
    try { setIch(await api<MeinProfilfoto>('profilfoto_loeschen')); setZustimmung(false); setMeldung(''); } catch (e) { setMeldung((e as Error).message); } finally { setSendet(false); }
  }

  async function grossZeigen(neu: boolean) {
    try { setGross(await api<string>('profilfoto_gross', { id: s.mitgliedId, neu })); } catch { /* Vorschau reicht */ }
  }

  if (laedt && !ich) return <Laden />;
  if (fehler && !ich) return <Fehler fehler={fehler} nochmal={neu} />;
  if (!ich) return null;

  if (schritt.art === 'pruefen') return <Laden text="Foto wird geprüft …" />;
  if (schritt.art === 'zuschnitt') {
    return (
      <div className="space-y-4">
        <div className="karte space-y-3 p-4">
          <h2 className="font-bold">Bildausschnitt wählen</h2>
          <Zuschnitt bild={schritt.bild} wert={schritt.ausschnitt} setze={(a) => setSchritt({ ...schritt, ausschnitt: a })} />
        </div>
        {schritt.ohnePruefung && <Hinweis art="warnung">Die automatische Gesichtsprüfung ist auf diesem Gerät nicht verfügbar. Der Vorstand prüft das Foto vor der Freigabe.</Hinweis>}
        {meldung && meldung !== 'ok' && <Hinweis art="fehler">{meldung}</Hinweis>}
        <div className="grid grid-cols-2 gap-3">
          <Knopf art="sekundaer" onClick={() => { setSchritt({ art: 'aus' }); setMeldung(''); }} disabled={sendet}>Abbrechen</Knopf>
          <Knopf onClick={speichern} laedt={sendet}>Speichern</Knopf>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="karte flex items-center gap-4 p-4">
        <Profilbild src={ich.mini} vorname={vorname} nachname={nachname} groesse={88} onClick={ich.mini ? () => void grossZeigen(false) : undefined} />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">{s.name}</p>
          <p className="text-sm text-slate-500">
            {ich.mini ? `Profilfoto seit ${datumKurz(ich.datum)} in der Mitgliederliste` : 'Noch kein Profilfoto in der Mitgliederliste'}
          </p>
        </div>
      </div>

      {ich.neuMini && (
        <div className="karte flex items-center gap-4 p-4">
          <Profilbild src={ich.neuMini} vorname={vorname} nachname={nachname} groesse={64} onClick={() => void grossZeigen(true)} />
          <div className="flex-1 text-sm">
            <p className="font-bold">Neues Foto wartet auf Freigabe</p>
            <p className="text-slate-500">Der Vorstand prüft es und gibt es frei – danach erscheint es in der Mitgliederliste.</p>
          </div>
        </div>
      )}
      {ich.hinweis && <Hinweis art="fehler"><b>Dein letztes Foto wurde nicht freigegeben:</b> {ich.hinweis}</Hinweis>}
      {meldung === 'ok' && <Hinweis art="ok">Gespeichert! Dein Foto erscheint nach der Freigabe durch den Vorstand.</Hinweis>}
      {schritt.art === 'fehler' && <Hinweis art="fehler">{schritt.text}</Hinweis>}
      {meldung && meldung !== 'ok' && <Hinweis art="fehler">{meldung}</Hinweis>}

      {!ich.einwilligung && (
        <label className="karte flex items-start gap-3 p-4 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-mgi-rot" checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
          <span>
            Ich bin einverstanden, dass mein Foto mit meinem Namen in der <b>Mitgliederliste der App</b> angezeigt wird – nur für angemeldete Mitglieder,
            nicht auf der Homepage. Das ist freiwillig; ich kann mein Foto jederzeit selbst löschen.
          </span>
        </label>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Knopf onClick={() => kamera.current?.click()} disabled={!einwilligung}><Icon name="kamera" className="h-5 w-5" /> Foto aufnehmen</Knopf>
        <Knopf art="sekundaer" onClick={() => galerie.current?.click()} disabled={!einwilligung}>Aus Galerie</Knopf>
      </div>
      <input ref={kamera} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => void gewaehlt(e.target.files)} />
      <input ref={galerie} type="file" accept="image/*" className="hidden" onChange={(e) => void gewaehlt(e.target.files)} />

      <Hinweis>
        Bitte ein <b>echtes Foto von dir</b> – kein Avatar, keine Grafik. Am besten von vorne, bei gutem Licht, ohne Sonnenbrille.
        Die App prüft das Gesicht direkt auf dem Handy; danach gibt der Vorstand das Foto frei.
      </Hinweis>

      {(ich.mini || ich.neuMini) && <Knopf art="gefahr" className="w-full" onClick={loeschen} laedt={sendet}>Foto löschen</Knopf>}

      <TelefonKarte wert={ich.telefon ?? ''} gespeichert={setIch} />
      <ThemenKarte ich={ich} gespeichert={setIch} />
      <Link to="/mitglieder" className="block text-center text-sm font-semibold text-himmel-700 underline dark:text-himmel-200">Zur Mitgliederliste</Link>

      {gross && (
        <button type="button" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" onClick={() => setGross('')} aria-label="Schließen">
          <img src={gross} alt="Profilfoto" className="max-h-full max-w-full rounded-2xl" />
        </button>
      )}
    </div>
  );
}

export default function Profilfoto() {
  return (
    <Seite titel="Mein Profil">
      <NurMitglied><Inhalt /></NurMitglied>
    </Seite>
  );
}
