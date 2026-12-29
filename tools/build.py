"""Build compact data.js for the Lisbon metro map from the GTFS feed and OSM relations.
usage: python -I build.py <gtfs_dir> <osm.json> public/data.js [period]
period: start of the service IDs to keep, such as I2_21092026; only needed when the feed has more than one
"""
import csv, json, math, sys, unicodedata, re
from collections import defaultdict
sys.stdout.reconfigure(encoding='utf-8')
G, OSM, OUT = sys.argv[1:4]
PERIOD = sys.argv[4] if len(sys.argv) > 4 else None

def rd(name):
    with open(f'{G}/{name}', encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))

def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z]', '', s)

def secs(t):
    h, m, s = map(int, t.split(':'))
    return h * 3600 + m * 60 + s

# --- geometry helpers (local metres around Lisbon) ---
LAT0 = 38.73
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110540
def xy(lon, lat): return (lon * KX, lat * KY)

# --- OSM: one ordered polyline per line, plus stop nodes ---
osm = json.load(open(OSM, encoding='utf-8'))
nodes = {e['id']: (e['lon'], e['lat']) for e in osm['elements'] if e['type'] == 'node'}
ways = {e['id']: e['nodes'] for e in osm['elements'] if e['type'] == 'way'}
rels = [e for e in osm['elements'] if e['type'] == 'relation']

def chain(rel):
    seq = []; first = True
    for m in rel['members']:
        if m['type'] != 'way' or m['role'] not in ('', None): continue
        w = list(ways[m['ref']])
        if not seq: seq = w; continue
        if first and seq[0] in (w[0], w[-1]): seq = seq[::-1]
        first = False
        if seq[-1] == w[0]: seq += w[1:]
        elif seq[-1] == w[-1]: seq += w[::-1][1:]
        else:
            # gap: join to nearest end
            a, b = nodes[seq[-1]], nodes[w[0]]; c = nodes[w[-1]]
            if math.dist(a, c) < math.dist(a, b): w = w[::-1]
            seq += w
    return [nodes[n] for n in seq]

LINE_OF = {'Azul': 'A', 'Amarela': 'B', 'Verde': 'C', 'Vermelha': 'D'}
lines = {}
for r in rels:
    name = r['tags']['name']
    lid = next(v for k, v in LINE_OF.items() if k in name)
    if lid in lines: continue  # one direction is enough
    pts = chain(r)
    stops = [nodes[m['ref']] for m in r['members'] if m['type'] == 'node' and m['role'].startswith('stop')]
    stopnames = []
    for m in r['members']:
        if m['type'] == 'node' and m['role'].startswith('stop'):
            el = next((e for e in osm['elements'] if e['type'] == 'node' and e['id'] == m['ref']), None)
            stopnames.append(el.get('tags', {}).get('name', '') if el else '')
    lines[lid] = dict(pts=pts, stops=list(zip(stopnames, stops)), colour=r['tags'].get('colour'))

def measure_of(pts):
    out = [0.0]
    for a, b in zip(pts, pts[1:]):
        out.append(out[-1] + math.dist(xy(*a), xy(*b)))
    return out

def project(pts, cum, p):
    P = xy(*p); best = (1e18, 0)
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        A, B = xy(*a), xy(*b)
        dx, dy = B[0] - A[0], B[1] - A[1]; L2 = dx * dx + dy * dy or 1e-9
        t = max(0, min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2))
        d = math.dist(P, (A[0] + t * dx, A[1] + t * dy))
        if d < best[0]: best = (d, cum[i] + t * math.sqrt(L2))
    return best

# --- GTFS ---
stops = rd('stops.txt')
station_of = {}
stations = {}
for s in stops:
    sid = s['parent_station'] or s['stop_id']
    station_of[s['stop_id']] = sid
    if not s['parent_station']:
        stations[sid] = dict(id=sid, name=s['stop_name'], lat=float(s['stop_lat']), lon=float(s['stop_lon']))

routes = {r['route_id']: r for r in rd('routes.txt')}
cal = {c['service_id']: c for c in rd('calendar.txt')}
trips = rd('trips.txt')
# service IDs start with their timetable period, such as I2_21092026
periods = defaultdict(list)
for sid in {t['service_id'] for t in trips}:
    m = re.match(r'[^_]+_\d{8}', sid)
    periods[m[0] if m else sid].append(sid)
if PERIOD is None and len(periods) == 1: PERIOD = next(iter(periods))
trips = [t for t in trips if PERIOD and t['service_id'].startswith(PERIOD)]
if not trips:
    print('Pick a period and add it to the command:')
    for p, ids in sorted(periods.items()):
        c = [cal[i] for i in ids if i in cal]
        print(' ', p, min((x['start_date'] for x in c), default='?'), 'to', max((x['end_date'] for x in c), default='?'))
    sys.exit(1)
trip_ids = {t['trip_id'] for t in trips}
st = defaultdict(list)
with open(f'{G}/stop_times.txt', encoding='utf-8-sig', newline='') as f:
    for r in csv.DictReader(f):
        if r['trip_id'] in trip_ids:
            st[r['trip_id']].append((int(r['stop_sequence']), station_of[r['stop_id']], secs(r['arrival_time']), secs(r['departure_time'])))

# station measures per line, using OSM stop nodes matched by name, else projection
line_out = {}
station_lines = defaultdict(set)
for t in trips: pass
for lid, L in lines.items():
    cum = measure_of(L['pts'])
    line_out[lid] = dict(id=lid, name=routes[lid]['route_long_name'], color='#' + routes[lid]['route_color'],
                         pts=[[round(x, 6), round(y, 6)] for x, y in L['pts']], len=round(cum[-1]), m={})
    L['cum'] = cum

for t in trips:
    for _, sid, _, _ in st[t['trip_id']]:
        station_lines[sid].add(t['route_id'])

for sid, lids in station_lines.items():
    S = stations[sid]
    for lid in lids:
        L = lines[lid]
        cand = [p for n, p in L['stops'] if norm(n) == norm(S['name']) or norm(n).startswith(norm(S['name'])[:8])]
        src = cand[0] if cand else (S['lon'], S['lat'])
        d, m = project(L['pts'], L['cum'], src)
        if d > 120: print('WARN far', lid, S['name'], round(d), 'osm' if cand else 'gtfs')
        line_out[lid]['m'][sid] = round(m)
        S.setdefault('lines', []).append(lid)

# --- trip patterns ---
patterns = {}; pat_list = []
out_trips = {'wd': [], 'we': []}
for t in trips:
    c = cal[t['service_id']]
    day = 'we' if c['saturday'] == '1' else 'wd'
    seq = sorted(st[t['trip_id']])
    t0 = seq[0][2]
    key = (t['route_id'], tuple(s[1] for s in seq), tuple(s[2] - t0 for s in seq), tuple(s[3] - t0 for s in seq))
    if key not in patterns:
        patterns[key] = len(pat_list)
        pat_list.append([key[0], list(key[1]), [x for pair in zip(key[2], key[3]) for x in pair], t['trip_headsign']])
    out_trips[day].append([patterns[key], t0])
for d in out_trips: out_trips[d].sort(key=lambda x: x[1])

# calendar exceptions: dates where weekend service runs on a weekday
holidays = sorted({r['date'] for r in rd('calendar_dates.txt') if r['exception_type'] == '1'})

feed = rd('feed_info.txt')[0]
data = dict(lines=line_out, stations=[stations[s] for s in sorted(station_lines)], patterns=pat_list,
            trips=out_trips, holidays=holidays, feed=dict(start=feed['feed_start_date'], end=feed['feed_end_date'], version=feed['feed_version']))
js = 'window.METRO=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w', encoding='utf-8').write(js)
print('patterns', len(pat_list), 'trips', {k: len(v) for k, v in out_trips.items()}, 'stations', len(data['stations']), 'bytes', len(js))
for lid, L in line_out.items(): print(lid, L['name'], L['len'], 'm', len(L['pts']), 'pts', sorted(L['m'].values())[:3], '...')
