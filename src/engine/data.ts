/**
 * Spieldaten aus dem Datensegment des Originals (`data/*.json`, erzeugt von tools/extract/make_data_json.py).
 * Quellen je Tabelle im Feld `_quelle` der JSON-Dateien.
 */
import staedteJson from '../../data/staedte.json';
import warenJson from '../../data/waren.json';
import boerseJson from '../../data/boerse.json';
import parameterJson from '../../data/parameter.json';
import felderJson from '../../data/felder.json';
import kunstJson from '../../data/kunst.json';
import punkteJson from '../../data/punkte.json';
import ereignisseJson from '../../data/ereignisse.json';
import kalenderJson from '../../data/kalender.json';
import termingeschaefteJson from '../../data/termingeschaefte.json';

export const STAEDTE: readonly string[] = staedteJson.namen;
export const ANZAHL_STAEDTE = 18;
export const ANZAHL_HAUPTSTAEDTE = 6;
export const ANZAHL_PLANTAGEN = 12;
/** Fahrzeit in Tagen, 0 abseits der Diagonale = keine Verbindung `[DATA:277–447]`. */
export const FAHRZEIT: readonly (readonly number[])[] = staedteJson.fahrzeit_tage;

export const WAREN: readonly string[] = warenJson.namen;
export const ANZAHL_WAREN = 13;
export const ERDOEL = 10;
/** Waren ab diesem Index sind Bodenschätze (Abbau). */
export const ERSTE_ABBAUWARE = 10;
export const BASIS_WELTPREIS: readonly number[] = warenJson.basis_weltpreis;
/** Ertragsindex [Ware][Plantage k]. */
export const ERTRAGSINDEX: readonly (readonly number[])[] = WAREN.map((w) => (warenJson.ertragsindex as Record<string, number[]>)[w]!);
/** Exportanteil in % [Ware][Plantage k]. */
export const EXPORTANTEIL: readonly (readonly number[])[] = WAREN.map((w) => (warenJson.exportanteil as Record<string, number[]>)[w]!);
/** Exportindex [Ware][Hauptstadt]. */
export const EXPORTINDEX: readonly (readonly number[])[] = WAREN.map((w) => (warenJson.exportindex as Record<string, number[]>)[w]!);
/** Länder der Export-/Produktionstabellen (Statistik 2). */
export const LAENDER: readonly string[] = warenJson.exportanteil_laender;
/** Exportanteil an der jährl. Ernte in % [Ware][Land], wie in Statistik 2 angezeigt. */
export const EXPORTANTEIL_LAND: readonly (readonly number[])[] = WAREN.map((w) => (warenJson.exportanteil_roh as Record<string, number[]>)[w]!);
/** Anteil an der Weltproduktion in % [Ware][Land], nur Anzeige (Statistik 2, `[DATA:2082–2198]`). */
export const WELTPRODUKTION: readonly (readonly number[])[] = WAREN.map((w) => (warenJson.weltproduktion as Record<string, number[]>)[w]!);

export const AKTIEN: readonly string[] = boerseJson.aktien;
export const BASISKURS: readonly number[] = boerseJson.basiskurs;
export const INFLATION: readonly number[] = boerseJson.inflation;
export const PREISNIVEAU: readonly number[] = boerseJson.preisniveau;

export const FELDER = felderJson.felder;

export const EPOCHEN: readonly string[] = kunstJson.epochen;
export const MALER: readonly string[] = kunstJson.maler;
export const START_AUKTIONEN = kunstJson.start_auktionen;

export const PUNKTE_KATEGORIEN = punkteJson.kategorien;
export const EREIGNISSE: readonly string[] = ereignisseJson.namen;

export const WOCHENTAGE: readonly string[] = kalenderJson.wochentage;
export const MONATE = kalenderJson.monate;

export const START_TERMINGESCHAEFTE = termingeschaefteJson.start;

export const PARAMETER_DATEN = parameterJson;
