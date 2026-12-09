#!/usr/bin/env python3
"""Leitet das Spielstand-Layout aus dem WRITE#-Code von TRESOR19.PRG ab.

Aufruf: python3 -I savegame_layout.py t19.ann START END SPIELERZAHL [TRE-Datei]
Liest die annotierte Disassembly (tools/re/annotate.py), erkennt Schleifen (Rücksprünge)
und WRITE#-Aufrufe und gibt je Dateizeile die geschriebenen Variablen aus. Mit TRE-Datei
werden die Werte daneben gestellt.
"""
import re, sys

ann, start, end, nplayers = sys.argv[1], int(sys.argv[2], 16), int(sys.argv[3], 16), int(sys.argv[4])
tre = sys.argv[5] if len(sys.argv) > 5 else None

ins = []
for l in open(ann, encoding='utf-8', errors='replace'):
    m = re.match(r'^([0-9a-f]{6})\s+(.*)$', l.rstrip())
    if not m: continue
    a = int(m.group(1), 16)
    if start <= a <= end: ins.append((a, m.group(2)))
idx = {a: i for i, (a, _) in enumerate(ins)}

def loop_bound(i):
    """Obergrenze der Schleife, deren Rücksprung bei ins[i] steht."""
    for j in range(i - 1, max(i - 6, -1), -1):
        t = ins[j][1]
        m = re.search(r'subql #(\d+),%d0', t)
        if m: return int(m.group(1))
        m = re.search(r'moveq #(\d+),%d1', t)
        if m and 'subl %d1,%d0' in ins[j + 1][1]: return int(m.group(1))
        if 'cmpl %a3@(-6),%d0' in t: return 'FOR'
    return '?'

# Schleifen: Rücksprung (b.. ziel < pc)
loops = []
for i, (a, t) in enumerate(ins):
    m = re.match(r'(ble[sw]?|blew|bles)\s+0x([0-9a-f]+)', t)
    if m:
        tgt = int(m.group(2), 16)
        if tgt < a and tgt in idx:
            b = loop_bound(i)
            if b == 'FOR':
                # Grenze des FOR: Quelle vor dem jsr FOR suchen
                k = idx[tgt]
                lim = '?'
                for j in range(k, max(k - 12, -1), -1):
                    if 'FOR' in ins[j][1] and 'jsr' in ins[j][1]:
                        for q in range(j - 1, max(j - 4, -1), -1):
                            mm = re.search(r'(V_[0-9a-f]{4}),%d0', ins[q][1]) or re.search(r'moveq #(\d+),%d0', ins[q][1])
                            if mm: lim = mm.group(1); break
                        break
                b = lim
            loops.append((tgt, a, b))

# Bedingte Abschnitte: "IF schleifenvar < N" (Vergleich, dann Vorwärtssprung bge/bgt)
conds = []
for i, (a, t) in enumerate(ins):
    m = re.match(r'(bge|bgt)[sw]?\s+0x([0-9a-f]+)', t)
    if not m: continue
    tgt = int(m.group(2), 16)
    if tgt <= a: continue
    n = None
    p1 = ins[i - 1][1] if i else ''
    p2 = ins[i - 2][1] if i > 1 else ''
    mm = re.search(r'subql #(\d+),%d0', p1)
    if mm: n = int(mm.group(1))
    mm = re.search(r'moveq #(\d+),%d1', p2)
    if mm and 'subl %d1,%d0' in p1: n = int(mm.group(1))
    if n is not None:
        conds.append((a, tgt, n, m.group(1)))

def count(b):
    if isinstance(b, int): return b + 1
    if b == 'V_7bd4': return nplayers
    try: return int(b) + 1
    except: return 1

# Lineare Folge von Ereignissen. Laufzeit-Einsprünge (GFA 3.0, a4-relativ):
#   -21860 int, -21876 Byte/Bool, -21832 float, -27000 String  -> Wert ohne Zeilenende
#   -21866 int, -21868 Byte/Bool, -21838 float, -21998 (Zeilenende allein) -> Zeile endet
#   -26986 Komma
VALUE = {-21860: ('int', False), -21876: ('bool', False), -21832: ('float', False), -27000: ('str', False),
         -21866: ('int', True), -21868: ('bool', True), -21838: ('float', True)}
events = []
for i, (a, t) in enumerate(ins):
    m = re.search(r'jsr %a4@\((-\d+)\)', t)
    if not m: continue
    off = int(m.group(1))
    if off in VALUE:
        var = '?'
        for j in range(i - 1, max(i - 25, -1), -1):
            if re.search(r'jsr %a4@\((-21752|-26986|-21860|-21866|-21876|-21868|-21832|-21838|-27000)\)', ins[j][1]): break
            mm = [v for v in re.findall(r'V_[0-9a-f]{4}', ins[j][1]) if v not in ('V_7f98', 'V_7f94', 'V_7f90', 'V_7f8c', 'V_7f80')]
            if mm: var = mm[-1]; break
        kind, final = VALUE[off]
        events.append((a, 'W', var, kind, not final))
    elif off == -21998:
        events.append((a, 'NL', None, None, None))

def keep(e, k):
    for (a, tgt, n, op) in conds:
        if a < e[0] < tgt and k is not None:
            if op == 'bge' and not k < n: return False
            if op == 'bgt' and not k <= n: return False
    return True

def expand(lo, hi, k=None):
    """Expandiert Ereignisse im Adressbereich [lo, hi] mit inneren Schleifen (k = Index der Schleife)."""
    out = []
    a = lo
    inner = sorted([L for L in loops if lo <= L[0] and L[1] <= hi and not (L[0] == lo and L[1] == hi)])
    # nur äußerste innere Schleifen
    top = []
    for L in inner:
        if not any(M != L and M[0] <= L[0] and L[1] <= M[1] for M in inner): top.append(L)
    evs = [e for e in events if lo <= e[0] <= hi]
    pos = lo
    for L in top:
        out += [e for e in evs if pos <= e[0] < L[0] and keep(e, k)]
        for kk in range(count(L[2])):
            out += expand(L[0], L[1], kk)
        pos = L[1] + 1
    out += [e for e in evs if pos <= e[0] <= hi and keep(e, k)]
    return out

seq = expand(start, end)
# Zeilen bilden: WRITE# mit Komma setzt fort, ohne Komma beendet die Zeile, Zeilenende beendet
lines, cur = [], []
for e in seq:
    if e[1] == 'W':
        cur.append('%s:%s' % (e[2], e[3]))
        if not e[4]:
            lines.append(cur); cur = []
    elif e[1] == 'NL':
        if cur: lines.append(cur); cur = []
if cur: lines.append(cur)
vals = open(tre, encoding='latin-1').read().splitlines() if tre else []
md = '--md' in sys.argv
if md:
    print('| Zeile | Variablen (Typ) | Werte in der Referenzdatei |')
    print('|---|---|---|')
def short(l):
    out, prev, n = [], None, 0
    for x in l + [None]:
        if x == prev: n += 1; continue
        if prev: out.append(prev + ('×%d' % n if n > 1 else ''))
        prev, n = x, 1
    return ' '.join(out)
for n, l in enumerate(lines, 1):
    v = vals[n - 1] if n - 1 < len(vals) else ''
    if md:
        print('| %d | `%s` | `%s` |' % (n, short(l), v[:80].replace('|', '/')))
    else:
        print('%4d  %-60s %s' % (n, short(l)[:60], v[:70]))
print('Zeilen erzeugt: %d, Datei: %d' % (len(lines), len(vals)), file=sys.stderr)
