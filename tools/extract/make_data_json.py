#!/usr/bin/env python3
"""Erzeugt data/*.json aus dem extrahierten Datensegment (docs/original/extracted/tresor19_data.tsv).

Jede Tabelle trägt ihre Quelle ([DATA:a–b] = Zeilenindex in der TSV) und, wo bekannt, die Codestelle,
die sie einliest ([RE:adr]). Bedeutungen siehe docs/spec/*.md.

Aufruf: python3 -I tools/extract/make_data_json.py <repo-wurzel>
"""
import json
import os
import sys

root = sys.argv[1] if len(sys.argv) > 1 else '.'
tsv = os.path.join(root, 'docs/original/extracted/tresor19_data.tsv')
out = os.path.join(root, 'data')
os.makedirs(out, exist_ok=True)

D = {}
with open(tsv, encoding='utf-8') as f:
    next(f)
    for line in f:
        p = line.rstrip('\n').split('\t')
        if len(p) >= 3 and p[0].isdigit():
            D[int(p[0])] = p[2]


def num(i):
    v = D[i]
    return int(v) if v.lstrip('-').isdigit() else float(v)


def rng(a, b, conv=num):
    return [conv(i) for i in range(a, b + 1)]


def src(a, b=None, re=None):
    s = f'[DATA:{a}–{b}]' if b is not None else f'[DATA:{a}]'
    return s + (f' [RE:{re}]' if re else '')


def dump(name, obj):
    with open(os.path.join(out, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write('\n')


# Städte und Fahrzeiten
staedte = rng(259, 276, lambda i: D[i])
vals = rng(277, 447)
M = [[0] * 18 for _ in range(18)]
k = 0
for r in range(18):
    for c in range(r, 18):
        M[r][c] = M[c][r] = vals[k]
        k += 1
dump('staedte.json', {
    '_quelle': {'namen': src(259, 276), 'fahrzeit': src(277, 447, '0x10d6') + ' obere Dreiecksmatrix inkl. Diagonale'},
    '_hinweis': 'Index 0–5 Hauptstädte (Auktionen), 6–17 Plantagenstädte (Plantage k = Stadt − 6). '
                'Fahrzeit 0 abseits der Diagonale = keine Verbindung. Siehe docs/spec/transport.md.',
    'namen': staedte,
    'hauptstaedte': list(range(6)),
    'fahrzeit_tage': M,
})

# Waren
waren = rng(448, 460, lambda i: D[i])
laender = ['Indien', 'Sri Lanka', 'Indonesien', 'Nigeria', 'Ghana', 'Brasilien', 'Kolumbien', 'Guatemala', 'USA']
roh = [[num(2199 + g * 9 + j) for j in range(9)] for g in range(13)]
# Umkopieren wie im Original (0x11dc): k9=k10=k11=alt k8, k8=alt k7, k7=alt k6, k6=alt k5
land_je_plantage = [0, 1, 2, 3, 4, 5, 5, 6, 7, 8, 8, 8]
dump('waren.json', {
    '_quelle': {
        'namen': src(448, 460),
        'basis_weltpreis': src(545, 557),
        'ertragsindex': src(2418, 2573, '0x136e') + ' je Ware 12 Plantagenstädte',
        'exportanteil': src(2199, 2315, '0x1184') + ' je Ware 9 Länder, auf 12 Plantagenstädte verteilt',
        'exportindex': src(2316, 2393, '0x1316') + ' je Ware 6 Hauptstädte',
        'weltproduktion': src(2082, 2198, '0x1f904') + ' je Ware 9 Länder, nur Anzeige in Statistik 2',
        'statistik2_pos': src(2052, 2081, '0x1f9d0 / 0x1fb8c') + ' Bildschirmpunkte der Balken (9 Länder, 6 Hauptstädte)',
    },
    '_hinweis': 'Ware 0–9 Anbau, 10–12 Abbau (Erdöl, Eisenerz, Stahlveredler). Weltpreis zur Laufzeit = Basis · f. '
                'Exportanteil in % der Ernte, die in den Exportteil des Lagers geht. Siehe docs/spec/wirtschaft.md, transport.md, '
                'termingeschaefte.md.',
    'namen': waren,
    'basis_weltpreis': rng(545, 557),
    'ertragsindex': {waren[g]: [num(2418 + g * 12 + k) for k in range(12)] for g in range(13)},
    'exportanteil_laender': laender,
    'exportanteil_roh': {waren[g]: roh[g] for g in range(13)},
    'exportanteil_land_je_plantage': land_je_plantage,
    'exportanteil': {waren[g]: [roh[g][land_je_plantage[k]] for k in range(12)] for g in range(13)},
    'exportindex': {waren[g]: [num(2316 + g * 6 + c) for c in range(6)] for g in range(13)},
    'weltproduktion': {waren[g]: [num(2082 + g * 9 + j) for j in range(9)] for g in range(13)},
    'statistik2_pos': {
        'laender': [[num(2052 + 2 * j), num(2053 + 2 * j)] for j in range(9)],
        'hauptstaedte': [[num(2070 + 2 * c), num(2071 + 2 * c)] for c in range(6)],
    },
})

# Börse und Preisniveau
dump('boerse.json', {
    '_quelle': {
        'aktien': src(214, 218), 'basiskurs': src(558, 562),
        'inflation': src(563, 623) + ' Index RANDOM(61); Index 60 ist schon der erste Wert der Preisniveau-Tabelle',
        'preisniveau': src(623, 640) + ' Index RANDOM(18)',
    },
    '_hinweis': 'Siehe docs/spec/boerse.md und wirtschaft.md.',
    'aktien': rng(214, 218, lambda i: D[i]),
    'basiskurs': rng(558, 562),
    'inflation': rng(563, 623),
    'preisniveau': rng(623, 640),
})

# Spielparameter (Standard aus DATA, Bereich aus TRESOR.RSC)
dump('parameter.json', {
    '_quelle': src(11, 19, '0x42d2') + ' Standardwerte; Min/Max aus TRESOR.RSC (docs/original/extracted/rsc_tre_params.txt)',
    'ebenenwechsel_deckblatt': {'standard': num(11), 'min': 4, 'max': 9, 'var': 'V_7b30'},
    'anbauzeit_tage': {'standard': num(12), 'min': 364, 'max': 1274, 'var': 'V_7aa4'},
    'brachzeit_tage': {'standard': num(13), 'min': 92, 'max': 317, 'var': 'V_7aa8'},
    'lager_anbau_t': {'standard': num(14), 'min': 10000, 'max': 85000, 'var': 'V_7abc'},
    'lager_abbau_t': {'standard': num(15), 'min': 50000, 'max': 250000, 'var': 'V_7ab8'},
    'ereignishaeufigkeit': {'standard': num(16), 'min': 6, 'max': 16, 'var': 'V_7aa0'},
    'termingeschaefte_monate': {'standard': num(17), 'min': 6, 'max': 11, 'var': 'V_7a9c'},
    'sabotage_vor_ausschluss': {'standard': num(18), 'min': 2, 'max': 7, 'var': 'V_7a98'},
    'mengenindex': {'standard': num(19), 'min': 0.8, 'max': 1.3, 'var': 'V_7d24'},
})

# Felder der Plantage
felder = []
for i in range(6):
    w, h, x, y = rng(128 + 4 * i, 131 + 4 * i)
    felder.append({'breite': w, 'hoehe': h, 'x': x, 'y': y, 'ha': w * h, 'abbau': i >= 4})
dump('felder.json', {
    '_quelle': src(128, 151),
    '_hinweis': 'Breite/Höhe in 16-px-Kacheln, Fläche = Breite · Höhe ha. Arbeiter 10 je ha (Anbau) bzw. 100 je ha (Abbau).',
    'felder': felder,
})

# Kunst
dump('kunst.json', {
    '_quelle': {'maler': src(219, 258), 'epochen': src(641, 648), 'start_auktionen': src(654, 669)},
    '_hinweis': 'Gemälde k = Epoche · 5 + Nr. (0–39). Epoche 0 = Klasse Langmaack. Siehe docs/spec/auktion.md, tresor.md.',
    'epochen': rng(641, 648, lambda i: D[i]),
    'maler': rng(219, 258, lambda i: D[i]),
    'start_auktionen': [{'datum': D[654 + 4 * i], 'stadt': D[655 + 4 * i], 'maler': D[656 + 4 * i], 'preis': num(657 + 4 * i)}
                        for i in range(4)],
})

# Punkte und Ereignisnamen
dump('punkte.json', {
    '_quelle': src(169, 182),
    '_hinweis': 'Kategorie und „Optimum“ der Statistik. Regeln in docs/spec/punkte.md.',
    'kategorien': [{'name': D[169 + 2 * i], 'optimum': num(170 + 2 * i)} for i in range(7)],
})
dump('ereignisse.json', {
    '_quelle': src(152, 168),
    '_hinweis': 'Namen für die Statistik „Ereignishäufigkeit“. Regeln in docs/spec/ereignisse.md.',
    'namen': rng(152, 168, lambda i: D[i]),
})
# Start-Termingeschäfte
dump('termingeschaefte.json', {
    '_quelle': src(670, 694, re='0x0b9a'),
    '_hinweis': 'Startliste der 5 Warentermingeschäfte (Monat 0–11, Preis 0). Reihenfolge Tag, Monat, Jahr, Stadt, Ware geprüft gegen SPIEL1_1960-02-09.TRE Zeilen 383–387. Regeln in docs/spec/termingeschaefte.md.',
    'start': [{'tag': num(670 + 5 * i), 'monat': num(671 + 5 * i), 'jahr': num(672 + 5 * i), 'stadt': num(673 + 5 * i),
               'ware': num(674 + 5 * i)} for i in range(5)],
})

# Geschichtsmeldungen: je Jahr 1960–1979 13 Paare (Schlüssel, Text), leere Paare füllen auf
geschichte = {}
for j in range(20):
    eintraege = []
    for i in range(13):
        a = 695 + 26 * j + 2 * i
        if D.get(a, '') != '':
            eintraege.append({'schluessel': D[a], 'text': D[a + 1]})
    geschichte[str(1960 + j)] = eintraege
dump('geschichte.json', {
    '_quelle': src(695, 1214, re='0x2cf8'),
    '_hinweis': 'Je Jahr bis zu 13 Meldungen. Schlüssel = Tag und Monat (1–12) ohne Trennzeichen, z. B. "41" = 4. Januar. '
                'Das Spiel vergleicht ihn mit Tag und Monat 0–11 (Eigenheit, siehe docs/spec/zeitlauf.md). Quelle der Texte: [UI] Literaturverzeichnis (Lehmann).',
    'jahre': geschichte,
})

# Kalender
dump('kalender.json', {
    '_quelle': {'wochentage': src(183, 189), 'monate': src(190, 213, re='0xf750')},
    '_hinweis': 'Februar hat in Schaltjahren (1960, 1964, … 1976) 29 Tage (docs/spec/auktion.md). Spielstart Freitag, 1. Jan. 1960.',
    'wochentage': rng(183, 189, lambda i: D[i]),
    'monate': [{'tage': num(190 + 2 * i), 'name': D[191 + 2 * i]} for i in range(12)],
})
print('geschrieben:', sorted(os.listdir(out)))

# Rebellion: Stellungen der 20 Rebellenkanonen und Trefferflächen der Plantage
reb = rng(2655, 2694)
ziele = rng(2695, 2722)
dump('rebellion.json', {
    '_quelle': {'rebellen': src(2655, 2694, '0xb40'), 'ziele': src(2695, 2722, '0x1a62a, 0x1b4f6')},
    '_hinweis': 'Bildschirmpunkte (640×400). rebellen: Mittelpunkt x, y je Kanone. ziele: x1, x2, y1, y2 je Feld 1–6, '
                'zuletzt die Gebäude. Siehe docs/spec/rebellion.md.',
    'rebellen': [[reb[2 * i], reb[2 * i + 1]] for i in range(20)],
    'ziele': [ziele[4 * i:4 * i + 4] for i in range(7)],
})
