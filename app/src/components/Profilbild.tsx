import { useState } from 'react';
import { klassen } from '../lib/helfer';

/** Rundes Profilbild – mit Foto oder neutralen Initialen (kein Avatar) */
export function Profilbild({ src, vorname, nachname, groesse = 64, className, onClick }: {
  src?: string; vorname: string; nachname: string; groesse?: number; className?: string; onClick?: () => void;
}) {
  const [kaputt, setKaputt] = useState(false);
  const initialen = ((vorname[0] ?? '') + (nachname[0] ?? '')).toUpperCase();
  const stil = { width: groesse, height: groesse };
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} style={stil}
      className={klassen('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-himmel-100 font-bold text-himmel-700 ring-2 ring-white dark:bg-slate-700 dark:text-himmel-200 dark:ring-slate-800', className)}
      aria-label={`${vorname} ${nachname}`}>
      {src && !kaputt
        ? <img src={src} alt="" className="h-full w-full object-cover" onError={() => setKaputt(true)} />
        : <span style={{ fontSize: groesse * 0.36 }}>{initialen}</span>}
    </Tag>
  );
}
