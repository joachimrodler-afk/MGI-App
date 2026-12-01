// Gesichtsprüfung für Profilfotos – läuft komplett auf dem Gerät (face-api.js, Tiny Face Detector, ~190 KB Modell).
// Die Bibliothek wird erst geladen, wenn jemand ein Profilfoto aufnimmt.

export interface Gesicht { x: number; y: number; breite: number; hoehe: number; sicherheit: number }

type FaceApi = typeof import('@vladmandic/face-api');
let laden: Promise<FaceApi> | null = null;

function faceApi(): Promise<FaceApi> {
  if (!laden) {
    laden = (async () => {
      const fa = await import('@vladmandic/face-api');
      const tf = fa.tf as unknown as { setBackend(b: string): Promise<boolean>; ready(): Promise<void> };
      try { if (!(await tf.setBackend('webgl'))) throw new Error('kein WebGL'); } catch { await tf.setBackend('cpu'); }
      await tf.ready();
      await fa.nets.tinyFaceDetector.loadFromUri(import.meta.env.BASE_URL + 'modelle');
      return fa;
    })();
    laden.catch(() => { laden = null; });
  }
  return laden;
}

/** Sucht Gesichter in einem Bild (Koordinaten im Pixelraum des übergebenen Bildes) */
export async function gesichterFinden(bild: HTMLCanvasElement): Promise<Gesicht[]> {
  const fa = await faceApi();
  const treffer = await fa.detectAllFaces(bild, new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }));
  return treffer.map((t) => ({ x: t.box.x, y: t.box.y, breite: t.box.width, hoehe: t.box.height, sicherheit: t.score }));
}

export type Pruefung = { ok: true; gesicht: Gesicht } | { ok: false; grund: string };

/** Genau ein gut erkennbares Gesicht? */
export function bewerte(gesichter: Gesicht[], bildBreite: number, bildHoehe: number, mindestAnteil = 0.12): Pruefung {
  if (gesichter.length === 0) return { ok: false, grund: 'Auf dem Foto wurde kein Gesicht erkannt. Bitte nimm ein echtes Foto von dir auf – von vorne und bei gutem Licht.' };
  if (gesichter.length > 1) return { ok: false, grund: 'Auf dem Foto sind mehrere Gesichter. Bitte nur du allein.' };
  const g = gesichter[0];
  if (g.breite < Math.min(bildBreite, bildHoehe) * mindestAnteil) return { ok: false, grund: 'Dein Gesicht ist zu klein. Bitte geh näher an die Kamera.' };
  return { ok: true, gesicht: g };
}
