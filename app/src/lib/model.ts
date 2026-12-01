/** Gemeinsame Datentypen (Frontend <-> Apps Script). */

export type Rolle = 'mitglied' | 'admin';

export interface Sitzung {
  token: string;
  mitgliedId: string;
  name: string;
  rolle: Rolle;
  /** 0 = unbegrenzt gültig */
  ablauf: number;
}

export interface Mitglied {
  id: string;
  vorname: string;
  nachname: string;
  rolle: Rolle;
  sparte: 'flug' | 'schiff' | '';
  aktiv: boolean;
  /** Super-Admin: nur von sich selbst änderbar */
  superAdmin?: boolean;
  /** nur in der Mitgliederliste für Admins */
  angemeldet?: boolean;
  /** ISO-Zeit der letzten Anmeldung ('' = unbekannt / seit neuem PIN noch nicht) */
  letzteAnmeldung?: string;
  /** Anzahl Geräte mit Push-Abo (nur Admin-Liste) */
  pushGeraete?: number;
}

export interface Termin {
  titel: string;
  beginn: string; // ISO
  ende: string;
  ganztaegig: boolean;
  ort?: string;
  beschreibung?: string;
}

export interface BluettiStatus {
  soc: number;
  solar_input_w: number;
  grid_input_w: number;
  ac_output_w: number;
  dc_output_w: number;
  net_power_w: number;
  dc_active: boolean;
  ac_active: boolean;
  pack_count: number;
  pack_internal: boolean;
  pack_b300_1: boolean;
  pack_b300_2: boolean;
  pack1_soc: number;
  pack2_soc: number;
  pack3_soc: number;
  connected: boolean;
}

export interface BluettiAntwort {
  erreichbar: boolean;
  daten?: BluettiStatus;
  zeit?: string; // Zeitpunkt der Messung (ISO)
  ausCache?: boolean;
}

export interface BluettiVerlauf {
  zeit: string;
  soc: number | null;
  solar: number | null;
}

export interface CheckIn {
  mitgliedId: string;
  name: string;
  seit: string;
  flugleiter: boolean;
}

export interface BrettBeitrag {
  id: string;
  kategorie: 'biete' | 'suche' | 'info';
  titel: string;
  text: string;
  preis?: string;
  kontakt?: string;
  fotos: string[]; // Bild-URLs (Drive)
  verfasserId: string;
  verfasser: string;
  erstellt: string;
  ablauf: string;
}

export interface Nachweise {
  /** EU-Kompetenznachweis A1/A3 (LBA) – ISO-Datum des Ablaufs */
  kenntnisnachweis?: string;
  /** Kenntnisnachweis des Verbands (z. B. DMFV) – ISO-Datum des Ablaufs */
  verband?: string;
}

export interface PushEinstellungen {
  /** nur für Admins: neue Zugangsanfragen */
  anfragen?: boolean;
  termine: boolean;
  mitteilungen: boolean;
  ergebnisse: boolean;
  brett: boolean;
  nachweise: boolean;
  /** Erinnerung an eigene Arbeitsdienst-Wochen */
  arbeitsdienst?: boolean;
}

/** Rabenschreck an der Wetterstation (nur Admins) */
export interface RabenschreckStatus {
  eingerichtet: boolean;
  erreichbar: boolean;
  aktiv: boolean | null;
  fehler?: string;
  zeit?: string;
}

/** Abschnitt im Bereich „Technik am Platz“ */
export interface TechnikAbschnitt {
  id: string;
  titel: string;
  icon: string;
  grafik: '' | 'wetterstation' | 'strom' | 'ladung';
  /** nur für angemeldete Mitglieder (z. B. Zahlenschloss) */
  nurMitglieder: boolean;
  text: string; // Markdown
  bilder: string[];
  reihenfolge: number;
  geaendert?: string;
  geaendertVon?: string;
}

/** Arbeitsliste für die App-Seite */
export interface ArbeitsdienstWocheVoll {
  kw: string;
  von: string;
  bis: string;
  vorbei: boolean;
  einsaetze: { zeile: number; einsatz: string; plaetze: ({ name: string; ich: boolean } | null)[] }[];
}
export interface ArbeitsdienstListe {
  wochen: ArbeitsdienstWocheVoll[];
  /** nur für Admins */
  tabelle?: string;
}

/** Eine Arbeitsdienst-Woche, in der das Mitglied eingetragen ist */
export interface ArbeitsdienstWoche {
  kw: string;
  von: string; // yyyy-mm-dd (Montag)
  bis: string;
  einsaetze: string[];
}

export interface Einstellungen {
  platzordnung: string; // Markdown
  notfallInfo: string; // Markdown: Erste-Hilfe-Kasten, Feuerlöscher, Kontakte
  notfallKontakte: { name: string; rolle: string; telefon: string }[];
  /** Zufahrt für den Rettungsdienst (zum Vorlesen am Telefon), leer = nicht anzeigen */
  zufahrt?: string;
  windGelb: number; // km/h Böen
  windRot: number;
  datenschutzFoto: string;
  checkinStunden: number;
}

// ---------------------------------------------------------------- Wettbewerbe
export type FeldTyp = 'zahl' | 'zeit' | 'janein' | 'liste';

export interface Feld {
  key: string;
  label: string;
  typ: FeldTyp;
  /** Bei typ = liste: Anzahl Werte (z. B. Anzahl Wertungsrichter) */
  anzahl?: number;
  min?: number;
  max?: number;
  einheit?: string;
}

export interface Konstante {
  key: string;
  label: string;
  wert: number;
}

/** z. B. Kunstflug-Figuren mit eigenem K-Faktor */
export interface ElementDef {
  bezeichnung: string; // „Figur“
  konstanten: string[]; // Schlüssel pro Element, z. B. ["k"]
  liste: { name: string; werte: Record<string, number> }[];
}

export interface Wertungsart {
  id: string;
  name: string;
  beschreibung: string;
  felder: Feld[];
  konstanten: Konstante[];
  elemente?: ElementDef;
  /** Formel pro Durchgang (bzw. pro Element, wenn elemente gesetzt) */
  formel: string;
  gesamt: 'summe' | 'bester' | 'streichen';
  streichAnzahl?: number;
  normieren1000: boolean;
  sortierung: 'hoch' | 'niedrig';
  gleichstand: 'bester_durchgang' | 'geteilt';
  version: number;
  geaendert: string;
}

export interface Teilnehmer {
  id: string;
  name: string;
  klasse: string;
}

export interface Wettbewerb {
  id: string;
  name: string;
  datum: string;
  /** Kopie der Wertungsart zum Zeitpunkt der Anlage (Formel-Version bleibt fest) */
  art: Wertungsart;
  klassen: string[];
  teilnehmer: Teilnehmer[];
  durchgaenge: number;
  status: 'offen' | 'abgeschlossen';
  erstellt: string;
}

export type FeldWert = number | number[];

export interface Eingabe {
  felder: Record<string, FeldWert>;
  elemente?: Record<string, FeldWert>[];
}

export interface Wertung {
  id: string;
  wettbewerbId: string;
  teilnehmerId: string;
  durchgang: number; // ab 1
  eingabe: Eingabe;
  richter: string;
  zeit: string;
}

// ---------------------------------------------------------------- Zugangsanfrage
export interface Anfrage {
  id: string;
  vorname: string;
  nachname: string;
  nachricht?: string;
  erstellt: string;
}

// ---------------------------------------------------------------- Flugbuch
export type Antrieb = 'segler' | 'elektro' | 'kolben' | 'turbine' | 'anderer';
export type Masse = '<250 g' | '<2 kg' | '<12 kg' | '<25 kg';
export type Wetter = 'klar' | 'leicht bedeckt' | 'bedeckt' | 'nebelig';
export type Windrichtung = 'N' | 'NO' | 'O' | 'SO' | 'S' | 'SW' | 'W' | 'NW';
export type Windstaerke = 'kein' | 'leicht' | 'mäßig' | 'stark';

export interface FlugbuchEintrag {
  id: string;
  datum: string; // TT.MM.JJJJ
  name: string;
  vorname: string;
  vereinGast: 'Verein' | 'Gast';
  kanal: string;
  schulungsnachweis: boolean;
  antrieb: Antrieb[];
  masse: Masse;
  beginn: string; // HH:mm
  ende: string;
  eingetragenVon: string;
  mitgliedId: string;
  beginnTs: string;
  endeTs: string;
  autoBeendet: boolean;
  /** Besondere Vorkommnisse (Freitext) */
  vorkommnisse?: string;
}

export interface Flugbedingungen {
  fangnetz: boolean;
  rasenGemaeht: boolean;
  wetter: Wetter;
  windrichtung: Windrichtung;
  windstaerke: Windstaerke;
}

export interface FlugleiterEintrag extends Flugbedingungen {
  id: string;
  datum: string;
  name: string;
  vorname: string;
  beginn: string;
  ende: string;
  mitgliedId: string;
  beginnTs: string;
  endeTs: string;
  autoBeendet: boolean;
}

export interface FlugbuchStatus {
  heute: string;
  piloten: FlugbuchEintrag[];
  flugleiter: FlugleiterEintrag[];
  anwesend: { anzahl: number; flugleiter: boolean; liste: CheckIn[] };
  autoStunden: number;
}

export interface PilotEingabe {
  art: 'verein' | 'gast';
  gastVorname?: string;
  gastName?: string;
  schulungsnachweis: boolean;
  antrieb: Antrieb[];
  masse: Masse | '';
  /** Fernsteuerkanal oder Frequenzverfahren (StRfF 8.1.7), z. B. „2,4 GHz“ */
  kanal: string;
  regelnBestaetigt: boolean;
}

// ---------------------------------------------------------------- Eigene Wetterstation
export interface WetterVerlaufPunkt {
  zeit: string;
  temperatur: number | null; // Mittelwert (24 h: Einzelmessung)
  tempMin?: number | null; // nur Tageswerte
  tempMax?: number | null;
  wind: number | null; // km/h, Mittelwert
  windMax: number | null; // km/h, Spitze im Zeitraum (24 h: null)
  luftdruck: number | null;
  luftfeuchte: number | null;
  batterie?: number | null; // V (Tageswerte: Tiefstwert des Tages)
}

export interface WetterVerlaufAntwort {
  tage: 1 | 7 | 30 | 365;
  punkte: WetterVerlaufPunkt[];
}

export interface WetterstationAntwort {
  erreichbar: boolean;
  daten?: {
    temperatur: number | null;
    wind: number | null; // km/h
    richtung: string | null; // N, NO, O, …
    luftdruck: number | null;
    luftfeuchte: number | null;
    batterie: number | null;
  };
  zeit?: string;
  ausCache?: boolean;
}

/** Eintrag der Mitgliederliste (für alle angemeldeten Mitglieder) */
export interface MitgliedKurz {
  id: string;
  vorname: string;
  nachname: string;
  /** freigegebenes Vorschaubild als data-URL ('' = kein Foto) */
  mini: string;
  fotoDatum: string;
  /** freiwillige Telefonnummer ('' = keine) */
  telefon?: string;
  /** Interessengebiete (Erfahrungsaustausch) */
  interessen?: string[];
  /** „Wo kann ich helfen?“ */
  hilfe?: string[];
}

/** Eigenes Profilfoto (Status) */
export interface MeinProfilfoto {
  mini: string;
  datum: string;
  /** wartet auf Freigabe */
  neuMini: string;
  neuDatum: string;
  /** Grund der Ablehnung durch den Vorstand */
  hinweis: string;
  /** Zeitpunkt der Einwilligung ('' = nicht erteilt) */
  einwilligung: string;
  /** freiwillige Telefonnummer */
  telefon?: string;
  interessen?: string[];
  hilfe?: string[];
}

/** Wartendes Profilfoto (Admin) */
export interface OffenesProfilfoto {
  id: string;
  name: string;
  neuMini: string;
  neuDatum: string;
  mini: string;
}
