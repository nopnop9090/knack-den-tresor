#!/usr/bin/env python3
"""Erzeugt src/ui/weltkarte_pfad.ts aus Natural Earth ne_110m_land (gemeinfrei, naturalearthdata.com).

Aufruf: python3 -I tools/map/make_worldmap.py <ne_110m_land.geojson> .
Projektion: plattkarte, Breite 80N..60S, Viewbox 0 0 1000 466 (Länge −180..180).
"""
import json, sys, pathlib

W, N, S = 1000.0, 80.0, -60.0
H = W * (N - S) / 360.0

def xy(lon, lat):
    lat = max(min(lat, N), S)
    return round((lon + 180) / 360 * W, 1), round((N - lat) / (N - S) * H, 1)

def main(src, root):
    g = json.load(open(src))
    teile = []
    for f in g['features']:
        geo = f['geometry']
        polys = [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']
        for poly in polys:
            ring = poly[0]
            if max(p[1] for p in ring) < S:  # Antarktis weglassen
                continue
            pts = [xy(*p) for p in ring]
            teile.append('M' + 'L'.join(f'{x:g},{y:g}' for x, y in pts) + 'Z')
    out = pathlib.Path(root, 'src/ui/weltkarte_pfad.ts')
    out.write_text(
        '// Erzeugt von tools/map/make_worldmap.py aus Natural Earth ne_110m_land (gemeinfrei). Nicht von Hand ändern.\n'
        f'export const KARTE_B = {W:g};\nexport const KARTE_H = {H:g};\nexport const KARTE_N = {N:g};\nexport const KARTE_S = {S:g};\n'
        f"export const LAND_PFAD = '{''.join(teile)}';\n")
    print(out, len(teile), 'Teile')

main(sys.argv[1], sys.argv[2])
