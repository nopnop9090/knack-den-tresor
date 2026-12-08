#!/usr/bin/env python3
"""Extrahiert Texte aus den GFA-BASIC-3.0-kompilierten Programmen von "Knack den Tresor".

Aufruf:  python3 -I tools/extract/extract_strings.py original/TRESOR docs/original/extracted

Erzeugt:
  manual_info_tre.txt   Datensegment von INFO_TRE.PRG (Spielanleitung V1.8)
  rsc_tre_params.txt    Datensegment von RSC_TRE.PRG (einstellbare Spielparameter)
  tresor19_data.tsv     Datensegment von TRESOR19.PRG, ein Eintrag pro Zeile (Index, Offset, Text)
  tresor19_ui.txt       String-Pool von TRESOR19.PRG (Dialog- und Meldungstexte)

Zeichensatz: Atari-ST-Zeichensatz ~ CP437 (ä=0x84, ö=0x94, ü=0x81, ß=0x9e).
"""
import struct, sys, os

def atari(b: bytes) -> str:
    return b.decode('cp437').replace('₧', 'ß')

def segments(path):
    d = open(path, 'rb').read()
    assert d[:2] == b'\x60\x1a', 'kein TOS-Programm'
    tlen, dlen, blen = struct.unpack('>III', d[2:14])
    return d, 28 + tlen, dlen

def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    for name, out in [('INFO_TRE.PRG', 'manual_info_tre.txt'), ('RSC_TRE.PRG', 'rsc_tre_params.txt')]:
        d, off, dlen = segments(os.path.join(src, name))
        items = d[off:off + dlen].split(b'\x00')
        open(os.path.join(dst, out), 'w', encoding='utf-8').write('\n'.join(atari(i) for i in items))
    d, off, dlen = segments(os.path.join(src, 'TRESOR19.PRG'))
    seg = d[off:off + dlen]
    # String-Pool (zusammenhängende Dialogtexte) beginnt mit der Monitor-Warnung
    pool = seg.find(b'Knack den Tresor|kann nur')
    with open(os.path.join(dst, 'tresor19_data.tsv'), 'w', encoding='utf-8') as f:
        f.write('idx\toffset_in_file\ttext\n')
        pos, idx = 0, 0
        limit = pool if pool > 0 else len(seg)
        for item in seg[:limit].split(b'\x00'):
            f.write(f'{idx}\t0x{off + pos:05x}\t{atari(item)}\n')
            pos += len(item) + 1; idx += 1
    if pool > 0:
        end = seg.find(b'.' * 20, pool)
        raw = atari(seg[pool:end if end > 0 else len(seg)])
        open(os.path.join(dst, 'tresor19_ui.txt'), 'w', encoding='utf-8').write(raw)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
