#!/usr/bin/env python3
"""Annotiert die Disassembly von TRESOR19.PRG (kompiliertes GFA-BASIC 3.0).

Aufruf:
  python3 -I tools/extract/tos_reloc.py original/TRESOR/TRESOR19.PRG build/t19
  m68k-linux-gnu-objdump -D -b binary -m m68k:68000 build/t19/text.bin > build/t19.dis
  python3 -I tools/re/annotate.py build/t19 build/t19.dis > build/t19.ann

Annotiert: Verweise auf Strings (String-Pool), Daten, Code; Aufrufe der GFA-Laufzeitbibliothek
(a4-relativ, Basis a4 = 0x2c82e) mit Namen aus RUNTIME; Variablen (a5-relativ) als V_xxxx.
Namen in RUNTIME mit '?' sind Vermutungen.
"""
import re, struct, sys

A4 = 0x2c82e          # lea 0x2482e,a4 ; adda.l #$8000,a4  (Startcode bei 0x2546c)
POOL = 0x393a8        # Beginn String-Pool im Datensegment

RUNTIME = {
    -20380: 'STRLIT(a2,len=d0)->a0',
    -20384: 'STRTMP?',
    -31632: 'IMUL d0*=d1 (auch logisches UND)',
    -12124: 'ADDR$ a1(d4)->a0 (String-Array 1D)',
    -12106: 'ADDR$ a1(d4,d5)->a0 (String-Array 2D)',
    -12160: 'LET a1(d4,d5)=a0$ (String-Array 2D)',
    -12180: 'LET a1(d4)=a0$?',
    -25688: 'CONCAT a1$+a0$',
    -25254: 'CONCAT a0$+LIT(a2,d0)',
    -25486: 'STRCMP a1$=a0$ ->d0',
    -22410: 'TEXT d1,d2,a0$',
    -31790: 'FLOAT(d0)->FAC',
    -19448: 'STR$(FAC)->a0',
    -20434: 'LEN(a0$)->d0?',
    -26390: 'RANDOM(d0)->d0  [(rnd16*n)>>16]',
    -26304: 'RND->FAC?',
    -29736: 'IDIV/MOD d0,d1?',
    -22720: 'FOR ... TO d0 (Limit auf a3-Stack)',
    -19658: 'PROC_ENTER',
    -19732: 'RETURN',
    -20682: 'LOCAL int(a0)',
    -20888: 'LOCAL float/str(a0)?',
    -20760: 'LOCAL ?(a0)',
    -13362: 'DIM 2D',
    -13384: 'DIM 1D',
    -13390: 'DIM ?',
    -29294: 'RESTORE (a2=DATA-Zeiger)',
    -12000: 'READ int->d0',
    -12018: 'READ ?',
    -12038: 'READ str->(a0)?',
    -21752: 'OPEN-Kanal #d0 waehlen (PRINT#/WRITE#)',
    -21866: 'WRITE# int d0',
    -21860: 'WRITE# int d0,',
    -21832: 'WRITE# float',
    -26986: 'WRITE# Zeilenende',
    -18648: 'INPUT# Kanal d0',
    -18512: 'INPUT# int->d0',
    -18486: 'INPUT# bool?',
    -18350: 'INPUT# float/str (a0)',
    -32004: 'TRUNC(FAC)->d0 (Float->Int)',
    -31344: 'FMUL FAC*=(a0)',
    -31338: 'FMUL FAC*=d3..d5',
    -31350: 'FMUL (a1)*(a0)',
    -31356: 'FMUL FLOAT(d0)*..',
    -31362: 'FMUL FLOAT(d0)*d3..',
    -31368: 'FMUL ?',
    -31378: 'MUL (a0)*=FAC',
    -32460: 'ADD (a0),FAC  [GFA: ADD var,x]',
    -32450: 'SUB (a0),FAC? [GFA: SUB var,x]',
    -32664: 'FCMP FAC,(a0) >?',
    -32612: 'FCMP FAC,(a0) <?',
    -23246: 'ALERT',
    -25406: 'OUT/PRINT CHR$(d0)?',
    -24180: 'GRAPHMODE/DEFFILL ?',
    -24204: 'DEFFILL ?', -24200: 'DEFFILL ?', -24196: 'DEFFILL ?', -24192: 'COLOR ?',
    -23472: 'PUT x,y,a$?',
    -23926: 'GET/BOX?',
    -14236: 'MOUSE/EVENT?',
    -22260: 'LET a1$=a0$?',
}

def main(d, disfile):
    t = open(f'{d}/text.bin', 'rb').read(); dd = open(f'{d}/data.bin', 'rb').read()
    full = t + dd; TL = len(t)
    rel = [int(x, 16) for x in open(f'{d}/reloc.txt').read().split()]
    refs = {r: struct.unpack('>I', full[r:r + 4])[0] for r in rel if r < TL}
    starts = sorted(set(v for v in refs.values() if v >= POOL))
    def s(v):
        i = starts.index(v); e = starts[i + 1] if i + 1 < len(starts) else v + 60
        return full[v:min(e, v + 80)].decode('cp437').replace('₧', 'ß')
    lines = open(disfile).read().split('\n')
    addrs = []
    for l in lines:
        m = re.match(r'\s*([0-9a-f]+):', l); addrs.append(int(m.group(1), 16) if m else None)
    for i, l in enumerate(lines):
        a = addrs[i]
        if a is None: print(l); continue
        ins = l.split('\t')[-1]
        notes = []
        nxt = next((x for x in addrs[i + 1:] if x is not None), a + 2)
        for k in range(a, nxt):
            if k in refs:
                v = refs[k]
                notes.append('STR "' + s(v) + '"' if v >= POOL else (f'DATA+{v - TL:#x}' if v >= TL else f'CODE {v:#x}'))
        m = re.search(r'(jsr|jmp) %a4@\((-?\d+)\)', ins)
        if m:
            off = int(m.group(2)); notes.append(RUNTIME.get(off, f'RT_{A4 + off:06x}'))
        ins2 = re.sub(r'%a5@\((-\d+)\)', lambda mm: f'V_{(-int(mm.group(1))):04x}', ins)
        print(f'{a:06x}  {ins2:<44}' + ('; ' + ' | '.join(notes) if notes else ''))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
