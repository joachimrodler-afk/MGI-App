import { useRef, useState } from 'react';

type Punkt = { zeit: string; wert: number | null };
type Farbe = { hell: string; dunkel: string };

/** „Schöne“ Achsenteilung für den automatischen Wertebereich */
function schritt(spanne: number) {
  const roh = spanne / 3;
  const p = 10 ** Math.floor(Math.log10(roh));
  for (const f of [1, 2, 2.5, 5, 10]) if (f * p >= roh) return f * p;
  return 10 * p;
}

const MIN = 60000, STD = 3600000, TAG = 86400000;

/**
 * Beschriftung der Zeitachse – unabhängig davon, wie viele Messpunkte es gibt
 * (auch wenn der Verlauf erst eine Stunde alt ist). Höchstens 8 Marken, auf runde Zeiten gelegt.
 */
export function zeitTicks(t0: number, t1: number): { zeit: string; text: string }[] {
  const spanne = Math.max(t1 - t0, 1);
  const schritte = [10 * MIN, 15 * MIN, 30 * MIN, STD, 2 * STD, 3 * STD, 6 * STD, 12 * STD, TAG, 2 * TAG, 7 * TAG, 14 * TAG];
  const s = schritte.find((x) => spanne / x <= 8);
  const erg: { zeit: string; text: string }[] = [];
  if (s) {
    // Startpunkt auf lokale volle Zeit runden (Tage: Mitternacht, Wochen: Montag)
    const start = new Date(t0);
    if (s < STD) start.setMinutes(Math.ceil(start.getMinutes() / (s / MIN)) * (s / MIN), 0, 0);
    else if (s < TAG) { start.setMinutes(0, 0, 0); if (start.getTime() < t0) start.setHours(start.getHours() + 1); while (start.getHours() % (s / STD)) start.setHours(start.getHours() + 1); }
    else { start.setHours(0, 0, 0, 0); if (start.getTime() < t0) start.setDate(start.getDate() + 1); if (s >= 7 * TAG) while (start.getDay() !== 1) start.setDate(start.getDate() + 1); }
    for (const z = new Date(start); z.getTime() <= t1; s < TAG ? z.setTime(z.getTime() + s) : z.setDate(z.getDate() + s / TAG)) {
      const text = s < TAG
        ? (z.getMinutes() ? `${z.getHours()}:${String(z.getMinutes()).padStart(2, '0')}` : `${z.getHours()} Uhr`)
        : spanne <= 8 * TAG ? z.toLocaleDateString('de-DE', { weekday: 'short' }) : z.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
      erg.push({ zeit: z.toISOString(), text });
    }
  } else {
    // länger als ~3 Monate: Monatsanfänge 
    const z = new Date(t0); z.setHours(0, 0, 0, 0); z.setDate(1); if (z.getTime() < t0) z.setMonth(z.getMonth() + 1);
    const jeder = 1;
    for (; z.getTime() <= t1; z.setMonth(z.getMonth() + jeder)) erg.push({ zeit: z.toISOString(), text: z.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '') });
  }
  return erg;
}

function pfadAus(punkte: Punkt[], x: (t: string) => number, y: (v: number) => number) {
  // Linie mit Lücken bei fehlenden Werten
  let pfad = '';
  let neu = true;
  for (const p of punkte) {
    if (p.wert === null) { neu = true; continue; }
    pfad += `${neu ? 'M' : 'L'}${x(p.zeit).toFixed(1)},${y(p.wert).toFixed(1)}`;
    neu = false;
  }
  return pfad;
}

/**
 * Einfaches Liniendiagramm mit Fadenkreuz-Tooltip.
 * Optional eine zweite Reihe derselben Einheit (gestrichelt, z. B. Böen oder Tageshöchstwert),
 * deren Punkte zu `punkte` gehören (gleiche Reihenfolge und Länge).
 * Zwei Größen mit unterschiedlicher Einheit (z. B. % und W) bekommen zwei eigene Diagramme.
 */
export function Verlauf({ titel, punkte, einheit, farbe, max, tage, bereich = 'null', nachkomma = 0, name, reihe2 }: {
  titel: string;
  punkte: Punkt[];
  einheit: string;
  farbe: Farbe;
  max?: number;
  tage: number;
  /** 'null': Achse von 0 bis max (Standard). 'auto': Achse passend zu den Werten (z. B. Temperatur, Luftdruck) */
  bereich?: 'null' | 'auto';
  nachkomma?: number;
  /** Name der Hauptreihe in der Legende (nur mit reihe2) */
  name?: string;
  reihe2?: { name: string; punkte: Punkt[]; farbe: Farbe };
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const B = 340, H = 140, L = 34, R = 8, O = 10, U = 22;
  const gueltig = punkte.filter((p) => p.wert !== null) as { zeit: string; wert: number }[];
  if (gueltig.length < 2) return null;
  const alle = [...gueltig.map((p) => p.wert), ...(reihe2?.punkte ?? []).filter((p) => p.wert !== null).map((p) => p.wert as number)];
  const t0 = new Date(punkte[0].zeit).getTime();
  const t1 = new Date(punkte[punkte.length - 1].zeit).getTime();

  let yMin = 0;
  let yMax: number;
  let ticksY: number[];
  if (bereich === 'auto') {
    const lo = Math.min(...alle), hi = Math.max(...alle);
    const st = schritt(Math.max(hi - lo, 2));
    yMin = Math.floor(lo / st) * st;
    yMax = Math.ceil(hi / st) * st;
    if (yMax === yMin) yMax = yMin + st;
    ticksY = [];
    for (let v = yMin; v <= yMax + st / 2; v += st) ticksY.push(Math.round(v * 100) / 100);
  } else {
    yMax = max ?? Math.max(10, Math.ceil(Math.max(...alle) / 100) * 100);
    ticksY = [0, yMax / 2, yMax];
  }
  const x = (t: string) => L + ((new Date(t).getTime() - t0) / Math.max(1, t1 - t0)) * (B - L - R);
  const y = (v: number) => O + (1 - (v - yMin) / (yMax - yMin)) * (H - O - U);

  const pfad = pfadAus(punkte, x, y);
  const pfad2 = reihe2 ? pfadAus(reihe2.punkte, x, y) : '';

  const d = (t: string) => new Date(t);
  const ticksX = zeitTicks(t0, t1);
  const fmtZeit = (t: string) =>
    tage <= 7 ? d(t).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })
    : d(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', year: tage > 31 ? '2-digit' : undefined });
  const fmtWert = (v: number) => v.toLocaleString('de-DE', { minimumFractionDigits: nachkomma, maximumFractionDigits: nachkomma });

  function bewegen(e: React.PointerEvent) {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * B;
    let best = 0, abst = Infinity;
    punkte.forEach((p, i) => {
      const dx = Math.abs(x(p.zeit) - px);
      if (dx < abst && p.wert !== null) { abst = dx; best = i; }
    });
    setHover(best);
  }
  const hp = hover !== null ? punkte[hover] : null;
  const hp2 = hover !== null && reihe2 ? reihe2.punkte[hover] : null;

  return (
    <figure className="karte p-4">
      <figcaption className="mb-2 flex items-baseline justify-between gap-2">
        <span className="font-bold">{titel}</span>
        <span className="text-right text-sm text-slate-500">
          {hp && hp.wert !== null ? (
            <>
              <b className="text-tinte dark:text-slate-100">{fmtWert(hp.wert)}{hp2 && hp2.wert !== null ? ` / ${fmtWert(hp2.wert)}` : ''} {einheit}</b> · {fmtZeit(hp.zeit)}
            </>
          ) : 'Antippen für Werte'}
        </span>
      </figcaption>
      <svg ref={ref} viewBox={`0 0 ${B} ${H}`} className="w-full touch-pan-y select-none" role="img"
        aria-label={`${titel}: zuletzt ${fmtWert(gueltig[gueltig.length - 1].wert)} ${einheit}`}
        onPointerMove={bewegen} onPointerDown={bewegen} onPointerLeave={() => setHover(null)}>
        {ticksY.map((v) => (
          <g key={v}>
            <line x1={L} x2={B - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeWidth="1" className="text-slate-200 dark:text-slate-700" />
            <text x={L - 5} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize="10" fill="currentColor" className="text-slate-500">{Math.round(v * 10) / 10}</text>
          </g>
        ))}
        {ticksX.map((tk) => (
          <text key={tk.zeit} x={x(tk.zeit)} y={H - 6} textAnchor="middle" fontSize="10" fill="currentColor" className="text-slate-500">{tk.text}</text>
        ))}
        {reihe2 && (
          <>
            <path d={pfad2} fill="none" strokeWidth="1.5" strokeDasharray="4 3" strokeLinejoin="round" className="dark:hidden" stroke={reihe2.farbe.hell} />
            <path d={pfad2} fill="none" strokeWidth="1.5" strokeDasharray="4 3" strokeLinejoin="round" className="hidden dark:block" stroke={reihe2.farbe.dunkel} />
          </>
        )}
        <path d={pfad} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="dark:hidden" stroke={farbe.hell} />
        <path d={pfad} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="hidden dark:block" stroke={farbe.dunkel} />
        {hp && hp.wert !== null && (
          <g>
            <line x1={x(hp.zeit)} x2={x(hp.zeit)} y1={O} y2={H - U} stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="text-slate-400" />
            {hp2 && hp2.wert !== null && <circle cx={x(hp.zeit)} cy={y(hp2.wert)} r="3.5" fill={reihe2!.farbe.hell} stroke="white" strokeWidth="1.5" />}
            <circle cx={x(hp.zeit)} cy={y(hp.wert)} r="4.5" fill={farbe.hell} stroke="white" strokeWidth="2" />
          </g>
        )}
      </svg>
      {reihe2 && (
        <div className="mt-1 flex justify-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 rounded" style={{ background: farbe.hell }} />{name ?? titel}</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: reihe2.farbe.hell }} />{reihe2.name}</span>
        </div>
      )}
    </figure>
  );
}
