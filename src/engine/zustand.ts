/**
 * Spielzustand. Aufbau angelehnt an den Spielstand des Originals (docs/original/SAVEGAME.md), damit sich
 * Original-Spielstände einlesen und Regeln daran prüfen lassen. In Klammern die Variable des Originals.
 * Indizes: Stadt 0–17 (0–5 Hauptstädte, 6–17 Plantagenstädte), Plantage k = Stadt − 6, Ware 0–12, Aktie 0–4,
 * Bild 0–39 (Epoche = Bild DIV 5), Fälschungsplätze 40–79.
 */
import type { Datum } from './kalender';

export const KEIN_ORT = -1;

export interface Bild {
  /** Stadt, in der das Bild steht; −1 = nicht im Besitz. */
  stadt: number;
  wert: number;
}

export interface Spieler {
  name: string;
  /** aktuelle Stadt bzw. Startstadt der laufenden Reise */
  stadt: number;
  /** Ziel der laufenden Reise (`V_7878`) */
  ziel: number;
  /** Restreisetage (`V_785a`) */
  restTage: number;
  /** Merkmal „in einer Hauptstadt“ (`V_773a`, transport.md) */
  inHauptstadt: boolean;
  bargeld: number;
  /** Kreditschuld (`V_78a2`, bank.md) */
  kredit: number;
  /** Stückzahl je Aktie */
  aktien: number[];
  /** zugesagte Mengen der 5 Termingeschäfte (`V_7860`) */
  terminZusage: number[];
  /** Forderung aus Überweisung an Spieler j (`V_787e(this, j)`, bank.md) */
  wechsel: number[];
  /** Tage seit letztem Besuch je Stadt (`V_784e`) */
  letzterBesuch: number[];
  /** Lager [Stadt][Ware] in t (`V_788a`) */
  lager: number[][];
  /** 80 Bildplätze: 0–39 Originale, 40–79 Fälschungen (Bild i + 40) */
  bilder: Bild[];
  /** Tresorziffern je Epoche (`V_77dc`, tresor.md) */
  tresor: number[];
  /** Ziffer bekannt je Epoche (`V_7956`) */
  tresorBekannt: boolean[];
  /** Rebellion in diesem Jahr ausgelöst (`V_7710`, rebellion.md) */
  rebellionAusgeloest: boolean;
  /** Sabotagezähler (`V_779a`) */
  sabotage: number;
  /** Ausschluss je Auktionsstadt (`V_770a`) */
  ausgeschlossen: boolean[];
  /** beim Transport gestohlenes Bild, −1 = keins (`V_7890`, galerie.md) */
  gestohlenesBild: number;
  /** Detektiv beauftragt (`V_7734`) */
  detektiv: boolean;
  /** Reise unterwegs verzögert: 0 nein, 1 ja, 2 verarbeitet (`V_7854`, zeitlauf.md) */
  verzoegert: number;
  /** zuletzt angebotenes Bild (`V_7866`) [TODO-RE] */
  letztesAngebot: number;
  /** Ebenenwechsel seit Zugbeginn (`V_7aac`, bildschirme.md) */
  ebenenwechsel: number;
}

export const TANKER = 0;
export const FRACHTER = 1;

export interface Schiff {
  /** Kapazität in t, 0 = nicht vorhanden (`V_77a0`) */
  kapazitaet: number;
  /** Zustand in % (`V_7836`) */
  zustand: number;
  /** Ware an Bord (`V_77a6`) */
  ware: number;
  /** Ladung in t (`V_77ac`) */
  ladung: number;
  /** −1 im Hafen, ≥ 12 unterwegs nach Stadt ziel − 12, < 12 auf der Rückfahrt (`V_77b8`) */
  ziel: number;
  /** Restfahrtage (`V_77b2`) */
  restTage: number;
  /** Fahrtage seit der letzten Zustandsminderung (`V_780c`) */
  fahrtage: number;
}

export interface Feld {
  /** −1 leer, sonst Ware */
  ware: number;
  /** Wachstumszähler in Tagen, negativ = Brache (`V_78ae`) */
  zaehler: number;
}

export interface Plantage {
  /** −1 frei, sonst Spielerindex */
  besitzer: number;
  /** Schiffe ständig warten (`V_7716`, transport.md) */
  wartungsvertrag: boolean;
  felder: Feld[];
  /** [Tanker, Frachter] */
  schiffe: Schiff[];
  /** Lageranteil für Export je Ware (`V_7848`) */
  exportTeil: number[];
  /** Lageranteil Inland je Ware (`V_7842`) */
  inlandTeil: number[];
}

export interface Auktion {
  bild: number;
  stadt: number;
  datum: Datum;
  startpreis: number;
}

export interface Termingeschaeft {
  /** Preis je t, 0 bei den Startgeschäften */
  preis: number;
  datum: Datum;
  ware: number;
  /** Lieferstadt (Hauptstadt) */
  stadt: number;
  /** Bedarf in t */
  bedarf: number;
  /** Tage bis zur Lieferung für „Info 2: Schätzungen“ (`V_7e54`, beim Erzeugen berechnet); fehlt bei den Startgeschäften */
  tage?: number;
}

export interface Parameter {
  /** Ebenenwechsel im Deckblatt (`V_7b30`) */
  ebenenwechsel: number;
  anbauzeit: number;
  brachzeit: number;
  lagerAnbau: number;
  lagerAbbau: number;
  ereignishaeufigkeit: number;
  terminMonate: number;
  sabotageVorAusschluss: number;
  mengenindex: number;
}

export interface Spiel {
  spieler: Spieler[];
  amZug: number;
  datum: Datum;
  /** Preisniveau f beim Start (`V_7dbc`, wirtschaft.md) */
  preisniveau: number;
  /** Teuerungsstufe 1–3 (`V_7bc0`, boerse.md) */
  teuerung: number;
  /** Reisekosten je Tag (`V_7bd0`) */
  reisekostenTag: number;
  /** Transportfaktor (`V_7db4`) */
  transportfaktor: number;
  /** Tagessatz für Lohn/Wartung/Werft (`V_7bbc`) */
  tagessatz: number;
  /** Inflation des letzten Monats (`V_7da4`) */
  inflationMonat: number;
  /** aufsummierte Inflation (`V_7d9c`) */
  inflationSumme: number;
  ausstellungsstadt: number;
  /** Aktienkurse */
  kurse: number[];
  /** relative Kursveränderung Aktien 1–4: [gesamt, Quartal] (`V_7a58`) */
  kursVeraenderung: number[][];
  /** 0 normal, 1 Verkauf ausgesetzt, 2 Ankauf ausgesetzt, Aktien 1–4 */
  aussetzung: number[];
  /** Kurs (ganzzahlig) je Monat 0–11 der Aktien 1–4 Hanse … Krone (`V_7902`) */
  kursverlauf: number[][];
  weltpreis: number[];
  /** Grundpreis je Bild (`V_78f0`) */
  grundpreis: number[];
  auktionen: Auktion[];
  termingeschaefte: Termingeschaeft[];
  plantagen: Plantage[];
  /** Ereignisstatistik (`V_78cc`) */
  ereignisStatistik: number[];
  parameter: Parameter;
  /** Geschichtsmeldungen eingeschaltet (`V_7a84`) */
  geschichteAn: boolean;
  /** nächster Eintrag der Geschichtsmeldungen des Jahres (`V_7ba8`) */
  geschichteIndex: number;
  /** Kaufpreis der freien Plantage, in der der Spieler zuletzt angekommen ist (`V_7b34`) */
  plantagenpreis: number;
  /** Merker „Transport der Bilder übernommen“ (`V_7a6e`, jahreswechsel.md) */
  transportUebernommen: boolean;
  /** Sieger (Spielerindex), sobald feststeht */
  sieger?: number;
  /** Spiel beendet */
  beendet: boolean;
  /** Enhanced Mode: Komfortfunktionen der Oberfläche (DEV-012, DEV-013). Fehlt der Wert (ältere Stände), gilt an. */
  enhanced?: boolean;
}
