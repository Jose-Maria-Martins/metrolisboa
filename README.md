# Subterrâneo

Every Lisbon metro train on a 3D map. Trains are placed by the official timetable (GTFS), not live tracking.

## Run

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8765
```

The map needs internet access (MapLibre from unpkg, tiles from OpenFreeMap). Any static host works (Cloudflare Pages, GitHub Pages, Netlify).

## Refresh the data

The timetable in `data.js` is valid to 31 Dec 2026. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://mobilitydatabase.org/feeds/gtfs/tld-716 and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter.
