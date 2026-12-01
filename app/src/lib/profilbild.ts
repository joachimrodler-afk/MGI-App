// Bildverarbeitung für Profilfotos: Einlesen (mit EXIF-Drehung), Zuschnitt, Export als JPEG.
// Beim Neuzeichnen auf ein Canvas gehen alle Metadaten (z. B. GPS-Standort) verloren – gewollt.

export const GROSS = 512; // Kantenlänge des gespeicherten Fotos
export const MINI = 128;  // Kantenlänge des Vorschaubilds in der Mitgliederliste

/** Datei einlesen und auf max. 1600 px verkleinern (Drehung laut EXIF wird vom Browser angewendet) */
export async function einlesen(datei: File): Promise<HTMLCanvasElement> {
  if (!datei.type.startsWith('image/')) throw new Error('Bitte ein Foto auswählen.');
  let quelle: ImageBitmap | HTMLImageElement;
  try {
    quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' });
  } catch {
    quelle = await new Promise<HTMLImageElement>((ok, fehler) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => fehler(new Error('Das Foto konnte nicht gelesen werden.'));
      img.src = URL.createObjectURL(datei);
    });
  }
  const max = 1600;
  const f = Math.min(1, max / Math.max(quelle.width, quelle.height));
  const c = document.createElement('canvas');
  c.width = Math.round(quelle.width * f);
  c.height = Math.round(quelle.height * f);
  c.getContext('2d')!.drawImage(quelle, 0, 0, c.width, c.height);
  if ('close' in quelle) quelle.close();
  return c;
}

/** Ausschnitt: Mittelpunkt (cx, cy) und Kantenlänge im Bildraum */
export interface Ausschnitt { cx: number; cy: number; kante: number }

/** Ausschnitt so begrenzen, dass er vollständig im Bild liegt */
export function begrenzen(a: Ausschnitt, breite: number, hoehe: number): Ausschnitt {
  const kante = Math.max(80, Math.min(a.kante, breite, hoehe));
  const h = kante / 2;
  return { kante, cx: Math.min(breite - h, Math.max(h, a.cx)), cy: Math.min(hoehe - h, Math.max(h, a.cy)) };
}

/** Startausschnitt: Gesicht in der Mitte, etwas oberhalb, mit Schultern */
export function startAusschnitt(breite: number, hoehe: number, g?: { x: number; y: number; breite: number; hoehe: number }): Ausschnitt {
  if (!g) return begrenzen({ cx: breite / 2, cy: hoehe / 2, kante: Math.min(breite, hoehe) }, breite, hoehe);
  return begrenzen({ cx: g.x + g.breite / 2, cy: g.y + g.hoehe * 0.55, kante: g.breite * 2.1 }, breite, hoehe);
}

export function zuschneiden(bild: HTMLCanvasElement, a: Ausschnitt, kante: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = kante;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bild, a.cx - a.kante / 2, a.cy - a.kante / 2, a.kante, a.kante, 0, 0, kante, kante);
  return c;
}

/** JPEG als data-URL; Qualität wird gesenkt, bis die Größe passt */
export function alsJpeg(c: HTMLCanvasElement, maxZeichen: number, qualitaet = 0.86): string {
  let q = qualitaet;
  let url = c.toDataURL('image/jpeg', q);
  while (url.length > maxZeichen && q > 0.4) { q -= 0.08; url = c.toDataURL('image/jpeg', q); }
  return url;
}
