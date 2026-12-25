#!/usr/bin/env python3
"""Downloads missing aerial photo tiles (GeoDanmark spring photo, 12.5 cm per pixel) into data/orto, as reference for modelling.
Needs a personal Datafordeler key in .env.local. The key is never printed. Usage: python3 scripts/fetch-orto.py [--list] [--east 575600]   (--east: only tiles from there on)
Tiles: 300 m squares named orto_<east>_<north>.jpg after their lower-left corner in EPSG:25832. Only those that touch the map are fetched."""
import json, os, re, sys, urllib.request, urllib.parse, urllib.error, concurrent.futures as cf, math
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'data', 'orto')
KY = 111320; KX = KY * math.cos(math.radians(56.156))
def utm(X, Y):
    p = math.radians(56.156 + Y / KY); l = math.radians(10.2075 + X / KX - 9); a = 6378137; f = 1 / 298.257222101; e2 = f * (2 - f); k = .9996; ep = e2 / (1 - e2)
    N = a / math.sqrt(1 - e2 * math.sin(p) ** 2); T = math.tan(p) ** 2; C = ep * math.cos(p) ** 2; A = l * math.cos(p)
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * p) - 35 * e2 ** 3 / 3072 * math.sin(6 * p))
    return 500000 + k * N * (A + (1 - T + C) * A ** 3 / 6), k * (M + N * math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24))
def inside(p, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
city = json.load(open(os.path.join(ROOT, 'data', 'city.json'))); x0, y0, x1, y1 = city['frame']; need = set(); x = x0
while x < x1:
    y = y0
    while y < y1:
        if any(inside((x, y), r) for r in city['area']): e, n = utm(x, y); need.add((574400 + int((e - 574400) // 300) * 300, 6223550 + int((n - 6223550) // 300) * 300))
        y += 10
    x += 10
east = int(sys.argv[sys.argv.index('--east') + 1]) if '--east' in sys.argv else 0
todo = sorted(t for t in need if t[0] >= east and not os.path.exists(os.path.join(OUT, 'orto_%d_%d.jpg' % t)) )
print(len(need), 'tiles touch the map,', len(todo), 'missing:', todo)
if '--list' in sys.argv: sys.exit()
env = dict(re.findall(r'^\s*(?:export\s+)?(\w+)\s*=\s*["\']?([^"\'\r\n]+)', open(os.path.join(ROOT, '.env.local')).read(), re.M)); key = next((v for k, v in env.items() if re.search('datafordel|api', k, re.I)), None) or sys.exit('No Datafordeler key in .env.local')
def get(t):
    e, n = t; q = urllib.parse.urlencode({'service': 'WMS', 'version': '1.3.0', 'request': 'GetMap', 'layers': 'orto_foraar', 'styles': '', 'crs': 'EPSG:25832', 'bbox': f'{e},{n},{e + 300},{n + 300}', 'width': 2400, 'height': 2400, 'format': 'image/jpeg', 'apikey': key})
    try: d = urllib.request.urlopen('https://wms.datafordeler.dk/GeoDanmarkOrto/orto_foraar/1.0.0/WMS?' + q, timeout=60).read()
    except urllib.error.HTTPError as x: return t, 'HTTP %d %s' % (x.code, x.read(300).decode('utf8', 'replace').replace(key, '***'))
    except Exception as x: return t, type(x).__name__
    if d[:2] != b'\xff\xd8': return t, 'not a picture: ' + d[:300].decode('utf8', 'replace').replace(key, '***')
    open(os.path.join(OUT, 'orto_%d_%d.jpg' % t), 'wb').write(d); return t, '%.1f MB' % (len(d) / 1e6)
with cf.ThreadPoolExecutor(4) as ex:
    for r in ex.map(get, todo): print(*r)
