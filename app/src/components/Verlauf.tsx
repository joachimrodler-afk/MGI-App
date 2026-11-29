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
  const ticksX =
    tage === 1 ? punkte.filter((p) => d(p.zeit).getMinutes() < 10 && d(p.zeit).getHours() % 6 === 0)
    : tage <= 7 ? punkte.filter((p) => d(p.zeit).getHours() === 0)
    : tage <= 31 ? punkte.filter((p) => d(p.zeit).getDay() === 1)
    : punkte.filter((p) => d(p.zeit).getDate() === 1);
  const fmtX = (t: string) =>
    tage === 1 ? `${d(t).getHours()} Uhr`
    : tage <= 7 ? d(t).toLocaleDateString('de-DE', { weekday: 'short' })
    : tage <= 31 ? d(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })
    : d(t).toLocaleDateString('de-DE', { month: 'short' }).replace('.', '');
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
        {ticksX.map((p) => (
          <text key={p.zeit} x={x(p.zeit)} y={H - 6} textAnchor="middle" fontSize="10" fill="currentColor" className="text-slate-500">{fmtX(p.zeit)}</text>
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
