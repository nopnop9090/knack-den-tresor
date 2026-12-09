# Spezifikation: Rebellion (Actionspiel) – Gerüst

Stand: 2026-12-09. Quelle: `TRESOR19.PRG` `0x1a392–0x1bd2c`. Die Spielmechanik des Actionteils ist noch nicht
entschlüsselt; Plan: im Emulator mit präpariertem Spielstand auslösen und aufzeichnen.

## Auslösung

- Zufallsereignis e = 19 (`ereignisse.md`), dann zusätzlich `RANDOM(5 − p) = 0` (p = Spielerzahl), oder direkt mit
  Erzwingungs-Merker (Aufrufparameter, z. B. für Tests).
- Zufälliger Spieler `RANDOM(p)` und Plantagenstadt `RANDOM(12)`; nur wenn die Plantage diesem Spieler gehört.
- Meldung „+++ Meldung für *Name* +++ Rebellion in *Stadt*. Guerillatruppen greifen Ihre Plantage an!“

## Ablauf (laut Texten)

- „*Name*, die Rebellen greifen an. Sie haben 20 Kanonen zur Verteidigung. (Maus in die Mitte, Positionieren und Mausklick,
  oder Taste, Pfeiltasten und Return)“
- Wahl der Geschwindigkeit der fliegenden Kugeln: NORMAL oder ZEITLUPE.
- Ergebnisse:
  - „Ihre Gebäude wurden stark beschädigt. Reperaturkosten: … DM“
  - „Gewinn durch erbeutete Kanonen: … DM“ / „Verlust durch zerstörte Kanonen: … DM“
  - „Es wurde eine Erdölstation getroffen. Eine gewaltige Explosion zerstörte die gesamte Plantage. Nach dem Wiederaufbau steht die
    Plantage wieder zum Verkauf.“
  - „Es wurde die gesamte Plantage sowie die Gebäude völlig zerstört. Nach dem Wiederaufbau und den Reperaturen steht die Plantage
    wieder zum Verkauf.“
- Zufallsanteile an mehreren Stellen (`RANDOM` bei `0x1b014–0x1ba66`) `[TODO-RE]`.

## Für das Remake

Das Actionspiel wird neu umgesetzt (Canvas), Regeln und Folgen wie im Original, sobald entschlüsselt.
Option „ohne Actionspiel“ (automatische Auflösung) wäre eine Abweichung und bekäme einen DEV-Eintrag.
